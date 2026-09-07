/**
 * Google Meet REST API v2 Integration Service
 * 
 * Official Scopes:
 * - https://www.googleapis.com/auth/meetings.space.created
 * - https://www.googleapis.com/auth/meetings.space.readonly
 * - https://www.googleapis.com/auth/meetings.space.settings
 */

export interface GoogleMeetSpace {
  name: string; // "spaces/{spaceId}"
  meetingUri: string; // "https://meet.google.com/abc-defg-hij"
  meetingCode: string; // "abc-defg-hij"
  config?: {
    accessType?: "OPEN" | "TRUSTED" | "RESTRICTED";
    entryPointAccess?: "ALL" | "CREATOR_APP_ONLY";
  };
  activeConference?: {
    conferenceRecord?: string;
  };
}

export const GOOGLE_MEET_SCOPES = [
  "https://www.googleapis.com/auth/meetings.space.created",
  "https://www.googleapis.com/auth/meetings.space.readonly",
  "https://www.googleapis.com/auth/meetings.space.settings"
];

/**
 * Creates a brand new Google Meet space using Google Meet API v2
 * @param accessToken Valid Google OAuth Access Token
 * @param options Optional configuration for space creation
 */
export async function createGoogleMeetSpace(
  accessToken: string,
  options?: {
    accessType?: "OPEN" | "TRUSTED" | "RESTRICTED";
  }
): Promise<GoogleMeetSpace> {
  if (!accessToken) {
    throw new Error("Không tìm thấy mã truy cập Google OAuth (Access Token). Vui lòng đăng nhập Google.");
  }

  const payload: any = {};
  if (options?.accessType) {
    payload.config = {
      accessType: options.accessType,
      entryPointAccess: "ALL"
    };
  }

  const response = await fetch("https://meet.googleapis.com/v2/spaces", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${accessToken}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const message = errorData?.error?.message || response.statusText || `Mã lỗi HTTP: ${response.status}`;
    throw new Error(`Google Meet API Error: ${message}`);
  }

  const data = await response.json();
  return data as GoogleMeetSpace;
}

/**
 * Retrieves details for an existing Google Meet space
 * @param accessToken Valid Google OAuth Access Token
 * @param spaceName Format: "spaces/{spaceId}" or simple ID
 */
export async function getGoogleMeetSpace(
  accessToken: string,
  spaceName: string
): Promise<GoogleMeetSpace> {
  if (!accessToken) {
    throw new Error("Chưa có Google Access Token.");
  }

  const formattedName = spaceName.startsWith("spaces/") ? spaceName : `spaces/${spaceName}`;
  const response = await fetch(`https://meet.googleapis.com/v2/${formattedName}`, {
    method: "GET",
    headers: {
      "Authorization": `Bearer ${accessToken}`
    }
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData?.error?.message || "Không thể tải thông tin phòng Google Meet.");
  }

  return response.json();
}
