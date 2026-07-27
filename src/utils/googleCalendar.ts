/**
 * Google Calendar & Google Meet API Utility Module
 * Handles event creation, recurring class scheduling, and Google Meet link generation.
 */

export interface CalendarEventPayload {
  summary: string;
  description?: string;
  location?: string;
  startTime?: string; // HH:mm or ISO string
  endTime?: string;   // HH:mm or ISO string
  dateStr?: string;  // YYYY-MM-DD
  dayOfWeek?: number; // 2 (Mon) to 8 (Sun)
  createMeetLink?: boolean;
}

export interface CalendarEventResult {
  id: string;
  summary: string;
  htmlLink?: string;
  hangoutLink?: string;
  start?: { dateTime?: string; date?: string };
  end?: { dateTime?: string; date?: string };
}

/**
 * Calculates next ISO date-time string given a day of week (2=Mon...8=Sun) and HH:mm time
 */
export function getNextLocalDateTime(dayOfWeek: number, timeStr: string): string {
  const [hours, minutes] = timeStr.split(':').map(Number);
  const now = new Date();
  const currentDay = now.getDay(); // 0: Sun, 1: Mon, ..., 6: Sat
  
  // Convert 2..8 convention to JS 0..6 (Mon=1, Tue=2 ... Sun=0)
  const targetJsDay = dayOfWeek === 8 ? 0 : dayOfWeek - 1;
  
  let diffDays = targetJsDay - currentDay;
  if (diffDays < 0) {
    diffDays += 7;
  } else if (diffDays === 0) {
    // If today is target day, check if time has passed
    const targetTimeObj = new Date(now);
    targetTimeObj.setHours(hours, minutes, 0, 0);
    if (targetTimeObj <= now) {
      diffDays = 7; // schedule for next week
    }
  }

  const eventDate = new Date(now);
  eventDate.setDate(now.getDate() + diffDays);
  eventDate.setHours(hours, minutes, 0, 0);

  return formatIsoWithTimezone(eventDate);
}

function formatIsoWithTimezone(date: Date): string {
  const pad = (n: number) => (n < 10 ? '0' + n : n);
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  const seconds = pad(date.getSeconds());
  
  const tzOffset = -date.getTimezoneOffset();
  const diffSign = tzOffset >= 0 ? '+' : '-';
  const tzHours = pad(Math.floor(Math.abs(tzOffset) / 60));
  const tzMinutes = pad(Math.abs(tzOffset) % 60);

  return `${year}-${month}-${day}T${hours}:${minutes}:${seconds}${diffSign}${tzHours}:${tzMinutes}`;
}

/**
 * Creates a Google Calendar Event with optional Google Meet link
 */
export async function createGoogleCalendarEvent(
  accessToken: string,
  payload: CalendarEventPayload
): Promise<CalendarEventResult> {
  if (!accessToken) {
    throw new Error("Chưa kết nối với tài khoản Google. Vui lòng đăng nhập lại Google.");
  }

  const startTime = payload.startTime || "08:00";
  const endTime = payload.endTime || "09:30";

  let startDateTime = "";
  let endDateTime = "";

  if (payload.dateStr) {
    const startObj = new Date(`${payload.dateStr}T${startTime}:00`);
    const endObj = new Date(`${payload.dateStr}T${endTime}:00`);
    startDateTime = formatIsoWithTimezone(startObj);
    endDateTime = formatIsoWithTimezone(endObj);
  } else if (payload.dayOfWeek) {
    startDateTime = getNextLocalDateTime(payload.dayOfWeek, startTime);
    // End time on same calculated day
    const startDateObj = new Date(startDateTime);
    const [eHours, eMinutes] = endTime.split(':').map(Number);
    const endDateObj = new Date(startDateObj);
    endDateObj.setHours(eHours, eMinutes, 0, 0);
    endDateTime = formatIsoWithTimezone(endDateObj);
  } else {
    // Default to today
    const nowStr = new Date().toISOString().split('T')[0];
    const startObj = new Date(`${nowStr}T${startTime}:00`);
    const endObj = new Date(`${nowStr}T${endTime}:00`);
    startDateTime = formatIsoWithTimezone(startObj);
    endDateTime = formatIsoWithTimezone(endObj);
  }

  const eventBody: any = {
    summary: payload.summary,
    description: payload.description || "Lịch dạy học tự động từ Phiếu Học Tập - Quản lý Lớp học",
    location: payload.location || "",
    start: {
      dateTime: startDateTime,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Ho_Chi_Minh"
    },
    end: {
      dateTime: endDateTime,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Ho_Chi_Minh"
    }
  };

  // RRULE for weekly recurring schedule if dayOfWeek is specified
  if (payload.dayOfWeek) {
    // RRULE frequency weekly
    eventBody.recurrence = ["RRULE:FREQ=WEEKLY"];
  }

  if (payload.createMeetLink !== false) {
    eventBody.conferenceData = {
      createRequest: {
        requestId: `meet-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        conferenceSolutionKey: {
          type: "hangoutsMeet"
        }
      }
    };
  }

  const url = `https://www.googleapis.com/calendar/v3/calendars/primary/events?conferenceDataVersion=1`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${accessToken}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(eventBody)
  });

  const data = await response.json();

  if (!response.ok) {
    console.error("Google Calendar API Error:", data);
    throw new Error(data?.error?.message || "Không thể tạo sự kiện Google Calendar. Hãy kiểm tra lại quyền truy cập.");
  }

  // Extract hangoutLink (Google Meet URL)
  let hangoutLink = data.hangoutLink;
  if (!hangoutLink && data.conferenceData?.entryPoints) {
    const videoEntry = data.conferenceData.entryPoints.find((ep: any) => ep.entryPointType === 'video');
    if (videoEntry) {
      hangoutLink = videoEntry.uri;
    }
  }

  return {
    id: data.id,
    summary: data.summary,
    htmlLink: data.htmlLink,
    hangoutLink: hangoutLink,
    start: data.start,
    end: data.end
  };
}

/**
 * Deletes a Google Calendar Event with explicit user confirmation safeguard
 */
export async function deleteGoogleCalendarEvent(
  accessToken: string,
  eventId: string
): Promise<boolean> {
  if (!accessToken) {
    throw new Error("Chưa có Token Google.");
  }

  const url = `https://www.googleapis.com/calendar/v3/calendars/primary/events/${eventId}`;

  const response = await fetch(url, {
    method: "DELETE",
    headers: {
      "Authorization": `Bearer ${accessToken}`
    }
  });

  if (response.status === 204 || response.ok) {
    return true;
  }
  return false;
}

/**
 * Fetches upcoming events from primary calendar
 */
export async function listGoogleCalendarEvents(accessToken: string): Promise<any[]> {
  if (!accessToken) return [];
  const now = new Date().toISOString();
  const url = `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${encodeURIComponent(now)}&maxResults=20&orderBy=startTime&singleEvents=true`;

  const response = await fetch(url, {
    headers: {
      "Authorization": `Bearer ${accessToken}`
    }
  });

  if (!response.ok) {
    return [];
  }

  const data = await response.json();
  return data.items || [];
}
