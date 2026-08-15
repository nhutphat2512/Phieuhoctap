import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'motion/react';
import { Student, useStore } from '../../store';
import {
  DeskPosition,
  ClassSeatingLayout,
  AttitudeBadge,
  PRESET_ATTITUDE_BADGES,
  AttendanceStatus,
  StudentSessionAttitude
} from '../../types/seating';
import { playStarChime, playRollTick, playWinnerFanfare, playSoftBeep } from '../../utils/seatingAudio';
import { isDevEnvironment } from '../../utils/env';

interface SeatingLayoutTabProps {
  students: Student[];
  onOpenDraft?: (studentId: string) => void;
}

const STORAGE_KEY_PREFIX = 'pht_classroom_seating_v1_';
const ATTITUDE_KEY_PREFIX = 'pht_session_attitude_v1_';

export function SeatingLayoutTab({ students, onOpenDraft }: SeatingLayoutTabProps) {
  const { updateDraft } = useStore();

  // Environment & Coming-soon state
  const isDev = isDevEnvironment();
  const [simulateProdView, setSimulateProdView] = useState<boolean>(false);
  const [isUnlockedInProd, setIsUnlockedInProd] = useState<boolean>(false);

  // 1. Classrooms list
  const classesList = useMemo(() => {
    const list = Array.from(new Set(students.map((s) => s.className).filter(Boolean)));
    return list.length > 0 ? list : ['Lớp Mặc Định'];
  }, [students]);

  const [selectedClass, setSelectedClass] = useState<string>(classesList[0] || 'Lớp Mặc Định');

  useEffect(() => {
    if (classesList.length > 0 && !classesList.includes(selectedClass)) {
      setSelectedClass(classesList[0]);
    }
  }, [classesList, selectedClass]);

  // Students belonging to current selected class
  const classStudents = useMemo(() => {
    return students.filter((s) => (s.className || 'Lớp Mặc Định') === selectedClass);
  }, [students, selectedClass]);

  // 2. Mode: 'live' (In-Class Attendance & Interactive Attitude) or 'edit' (Design Desk Layout)
  const [activeMode, setActiveMode] = useState<'live' | 'edit'>('live');

  // 3. Layout State
  const [layout, setLayout] = useState<ClassSeatingLayout>(() => {
    return loadLayoutForClass(selectedClass, classStudents);
  });

  useEffect(() => {
    const loaded = loadLayoutForClass(selectedClass, classStudents);
    setLayout(loaded);
  }, [selectedClass]);

  const saveLayout = (newLayout: ClassSeatingLayout) => {
    setLayout(newLayout);
    try {
      localStorage.setItem(`${STORAGE_KEY_PREFIX}${newLayout.className}`, JSON.stringify(newLayout));
    } catch (e) {
      console.warn('Failed to save seating layout:', e);
    }
  };

  // 4. Session Attitude & Attendance Record for Today
  const todayDateStr = useMemo(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }, []);

  const [sessionData, setSessionData] = useState<Record<string, StudentSessionAttitude>>(() => {
    try {
      const raw = localStorage.getItem(`${ATTITUDE_KEY_PREFIX}${todayDateStr}`);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  const updateStudentAttitude = (
    studentId: string,
    updater: (prev: StudentSessionAttitude) => StudentSessionAttitude
  ) => {
    setSessionData((prevAll) => {
      const current = prevAll[studentId] || {
        studentId,
        dateString: todayDateStr,
        stars: 0,
        badges: [],
        quickNotes: [],
        attendanceStatus: 'unmarked',
        lastUpdated: new Date().toISOString(),
      };
      const updated = updater(current);
      const nextAll = { ...prevAll, [studentId]: updated };
      try {
        localStorage.setItem(`${ATTITUDE_KEY_PREFIX}${todayDateStr}`, JSON.stringify(nextAll));
      } catch (e) {
        console.warn('Failed to save session attitude:', e);
      }
      return nextAll;
    });
  };

  // Floating star animations container
  const [floatingStars, setFloatingStars] = useState<
    { id: string; x: number; y: number; text: string }[]
  >([]);

  const triggerFloatingStar = (e: React.MouseEvent, text: string = '+1') => {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const starId = Math.random().toString();
    setFloatingStars((prev) => [
      ...prev,
      {
        id: starId,
        x: rect.left + rect.width / 2,
        y: rect.top,
        text,
      },
    ]);
    setTimeout(() => {
      setFloatingStars((prev) => prev.filter((s) => s.id !== starId));
    }, 1200);
  };

  // 5. Drawer / Modal for selected desk or student
  const [selectedSeatDetail, setSelectedSeatDetail] = useState<{
    deskId: string;
    seatIndex: number;
    studentId: string | null;
  } | null>(null);

  const activeStudentInDrawer = useMemo(() => {
    if (!selectedSeatDetail?.studentId) return null;
    return students.find((s) => s.id === selectedSeatDetail.studentId) || null;
  }, [selectedSeatDetail, students]);

  // 6. Unassigned students tray
  const assignedStudentIds = useMemo(() => {
    const set = new Set<string>();
    layout.desks.forEach((d) => {
      d.seatStudentIds.forEach((id) => {
        if (id) set.add(id);
      });
    });
    return set;
  }, [layout]);

  const unassignedStudents = useMemo(() => {
    return classStudents.filter((s) => !assignedStudentIds.has(s.id));
  }, [classStudents, assignedStudentIds]);

  // 7. Drag and Drop & 1-Click Placement State
  const [draggedStudentId, setDraggedStudentId] = useState<string | null>(null);
  const [activeSelectedStudentId, setActiveSelectedStudentId] = useState<string | null>(null);
  const [hoveredDropSeat, setHoveredDropSeat] = useState<{ deskId: string; seatIndex: number } | null>(null);

  // 7b. Desk Drag & Drop and Drop Targets
  const [draggedDeskId, setDraggedDeskId] = useState<string | null>(null);
  const [hoveredDeskTargetId, setHoveredDeskTargetId] = useState<string | null>(null);
  const [hoveredGroupTarget, setHoveredGroupTarget] = useState<string | null>(null);

  // 8. Desk Management Modal State (Add/Edit Desk)
  const [isAddDeskModalOpen, setIsAddDeskModalOpen] = useState(false);
  const [editingDesk, setEditingDesk] = useState<DeskPosition | null>(null);
  const [newDeskForm, setNewDeskForm] = useState<{
    label: string;
    groupName: string;
    seatCapacity: number;
    customGroup: string;
  }>({
    label: '',
    groupName: 'Dãy 1 (Bên Trái)',
    seatCapacity: 2,
    customGroup: '',
  });

  // 8b. Group Management Modal State (Add / Rename Dãy)
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [groupModalMode, setGroupModalMode] = useState<'add' | 'rename'>('add');
  const [groupOldName, setGroupOldName] = useState<string>('');
  const [groupInputName, setGroupInputName] = useState<string>('');

  const existingGroupNames = useMemo(() => {
    const names = Array.from(new Set(layout.desks.map((d) => d.groupName).filter(Boolean))) as string[];
    return names.length > 0 ? names : ['Dãy 1 (Bên Trái)', 'Dãy 2 (Bên Phải)'];
  }, [layout.desks]);

  // Apply Classroom Preset (2 Dãy, 3 Dãy, 4 Dãy, 4 Tổ) while keeping all seated students
  const applyPresetLayout = (preset: '2_rows' | '3_rows' | '4_rows' | '4_groups') => {
    const seatedStudentIds: string[] = [];
    layout.desks.forEach((d) => {
      d.seatStudentIds.forEach((sid) => {
        if (sid) seatedStudentIds.push(sid);
      });
    });

    const totalStudents = classStudents.length;
    const newDesks: DeskPosition[] = [];

    if (preset === '2_rows') {
      const rowNames = ['Dãy 1 (Bên Trái)', 'Dãy 2 (Bên Phải)'];
      const desksPerRow = Math.max(4, Math.ceil(totalStudents / 4));
      let deskIdx = 1;
      for (let c = 0; c < 2; c++) {
        for (let r = 0; r < desksPerRow; r++) {
          newDesks.push({
            id: `desk-2row-${c}-${r}-${Date.now()}-${deskIdx}`,
            label: `Bàn ${deskIdx}`,
            row: r,
            col: c,
            groupName: rowNames[c],
            seatCapacity: 2,
            seatStudentIds: [null, null],
          });
          deskIdx++;
        }
      }
    } else if (preset === '3_rows') {
      const rowNames = ['Dãy 1 (Bên Trái)', 'Dãy 2 (Ở Giữa)', 'Dãy 3 (Bên Phải)'];
      const desksPerRow = Math.max(3, Math.ceil(totalStudents / 6));
      let deskIdx = 1;
      for (let c = 0; c < 3; c++) {
        for (let r = 0; r < desksPerRow; r++) {
          newDesks.push({
            id: `desk-3row-${c}-${r}-${Date.now()}-${deskIdx}`,
            label: `Bàn ${deskIdx}`,
            row: r,
            col: c,
            groupName: rowNames[c],
            seatCapacity: 2,
            seatStudentIds: [null, null],
          });
          deskIdx++;
        }
      }
    } else if (preset === '4_rows') {
      const rowNames = ['Dãy 1', 'Dãy 2', 'Dãy 3', 'Dãy 4'];
      const desksPerRow = Math.max(3, Math.ceil(totalStudents / 8));
      let deskIdx = 1;
      for (let c = 0; c < 4; c++) {
        for (let r = 0; r < desksPerRow; r++) {
          newDesks.push({
            id: `desk-4row-${c}-${r}-${Date.now()}-${deskIdx}`,
            label: `Bàn ${deskIdx}`,
            row: r,
            col: c,
            groupName: rowNames[c],
            seatCapacity: 2,
            seatStudentIds: [null, null],
          });
          deskIdx++;
        }
      }
    } else if (preset === '4_groups') {
      const rowNames = ['Tổ 1 (Nhóm 1)', 'Tổ 2 (Nhóm 2)', 'Tổ 3 (Nhóm 3)', 'Tổ 4 (Nhóm 4)'];
      let deskIdx = 1;
      for (let c = 0; c < 4; c++) {
        for (let r = 0; r < 2; r++) {
          newDesks.push({
            id: `desk-grp-${c}-${r}-${Date.now()}-${deskIdx}`,
            label: `Bàn Tổ ${c + 1}.${r + 1}`,
            row: r,
            col: c,
            groupName: rowNames[c],
            seatCapacity: 4,
            seatStudentIds: [null, null, null, null],
          });
          deskIdx++;
        }
      }
    }

    // Refill seated students in order
    let sIdx = 0;
    newDesks.forEach((desk) => {
      for (let i = 0; i < desk.seatCapacity; i++) {
        if (sIdx < seatedStudentIds.length) {
          desk.seatStudentIds[i] = seatedStudentIds[sIdx];
          sIdx++;
        }
      }
    });

    saveLayout({
      className: selectedClass,
      layoutTemplate: 'custom',
      gridRows: 4,
      gridCols: 3,
      desks: newDesks,
      updatedAt: new Date().toISOString(),
    });
    playSoftBeep();
  };

  const handleOpenAddDeskModal = (presetGroup?: string) => {
    const nextDeskNumber = layout.desks.length + 1;
    setEditingDesk(null);
    setNewDeskForm({
      label: `Bàn ${nextDeskNumber}`,
      groupName: presetGroup || existingGroupNames[0] || 'Dãy 1 (Bên Trái)',
      seatCapacity: 2,
      customGroup: '',
    });
    setIsAddDeskModalOpen(true);
  };

  const handleOpenEditDeskModal = (desk: DeskPosition, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEditingDesk(desk);
    setNewDeskForm({
      label: desk.label,
      groupName: desk.groupName || existingGroupNames[0] || 'Dãy 1 (Bên Trái)',
      seatCapacity: desk.seatCapacity,
      customGroup: '',
    });
    setIsAddDeskModalOpen(true);
  };

  const handleSaveDesk = (e: React.FormEvent) => {
    e.preventDefault();
    const finalGroupName =
      newDeskForm.groupName === '__custom__'
        ? newDeskForm.customGroup.trim() || 'Khu Vực Bàn Mới'
        : newDeskForm.groupName;

    if (editingDesk) {
      const newDesks = layout.desks.map((d) => {
        if (d.id === editingDesk.id) {
          let nextSeats = [...d.seatStudentIds];
          if (newDeskForm.seatCapacity > nextSeats.length) {
            nextSeats = [
              ...nextSeats,
              ...Array(newDeskForm.seatCapacity - nextSeats.length).fill(null),
            ];
          } else if (newDeskForm.seatCapacity < nextSeats.length) {
            nextSeats = nextSeats.slice(0, newDeskForm.seatCapacity);
          }
          return {
            ...d,
            label: newDeskForm.label.trim() || d.label,
            groupName: finalGroupName,
            seatCapacity: newDeskForm.seatCapacity,
            seatStudentIds: nextSeats,
          };
        }
        return d;
      });

      saveLayout({
        ...layout,
        layoutTemplate: 'custom',
        desks: newDesks,
        updatedAt: new Date().toISOString(),
      });
    } else {
      const newId = `desk-custom-${Date.now()}`;
      const newDeskObj: DeskPosition = {
        id: newId,
        label: newDeskForm.label.trim() || `Bàn ${layout.desks.length + 1}`,
        row: layout.desks.length,
        col: 0,
        groupName: finalGroupName,
        seatCapacity: newDeskForm.seatCapacity,
        seatStudentIds: Array(newDeskForm.seatCapacity).fill(null),
      };

      saveLayout({
        ...layout,
        layoutTemplate: 'custom',
        desks: [...layout.desks, newDeskObj],
        updatedAt: new Date().toISOString(),
      });
    }

    setIsAddDeskModalOpen(false);
    playSoftBeep();
  };

  const handleDeleteDesk = (deskId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const targetDesk = layout.desks.find((d) => d.id === deskId);
    const seatedCount = targetDesk?.seatStudentIds.filter(Boolean).length || 0;

    const confirmMsg = seatedCount > 0
      ? `Bàn "${targetDesk?.label}" đang có ${seatedCount} học sinh. Xóa bàn này sẽ chuyển các em về danh sách Chưa Xếp Chỗ. Tiếp tục?`
      : `Xóa bàn "${targetDesk?.label}"?`;

    if (!window.confirm(confirmMsg)) return;

    const newDesks = layout.desks.filter((d) => d.id !== deskId);
    saveLayout({
      ...layout,
      layoutTemplate: 'custom',
      desks: newDesks,
      updatedAt: new Date().toISOString(),
    });
    playSoftBeep();
  };

  const handleMoveDesk = (deskId: string, direction: 'up' | 'down', e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const index = layout.desks.findIndex((d) => d.id === deskId);
    if (index < 0) return;

    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= layout.desks.length) return;

    const newDesks = [...layout.desks];
    const temp = newDesks[index];
    newDesks[index] = newDesks[targetIndex];
    newDesks[targetIndex] = temp;

    saveLayout({
      ...layout,
      layoutTemplate: 'custom',
      desks: newDesks,
      updatedAt: new Date().toISOString(),
    });
    playSoftBeep();
  };

  const handleMoveDeskToGroup = (deskId: string, targetGroupName: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const newDesks = layout.desks.map((d) => {
      if (d.id === deskId) {
        return { ...d, groupName: targetGroupName };
      }
      return d;
    });

    saveLayout({
      ...layout,
      layoutTemplate: 'custom',
      desks: newDesks,
      updatedAt: new Date().toISOString(),
    });
    playSoftBeep();
  };

  // Drag and Drop Desk Logic
  const handleDeskDragStart = (deskId: string, e: React.DragEvent) => {
    setDraggedDeskId(deskId);
    e.dataTransfer.setData('application/x-desk-id', deskId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDeskDropOnDesk = (targetDeskId: string, e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const sourceDeskId = e.dataTransfer.getData('application/x-desk-id') || draggedDeskId;
    if (!sourceDeskId || sourceDeskId === targetDeskId) {
      setDraggedDeskId(null);
      setHoveredDeskTargetId(null);
      return;
    }

    const sourceDesk = layout.desks.find((d) => d.id === sourceDeskId);
    const targetDesk = layout.desks.find((d) => d.id === targetDeskId);
    if (!sourceDesk || !targetDesk) return;

    const newDesks = [...layout.desks];
    const sourceIndex = newDesks.findIndex((d) => d.id === sourceDeskId);
    newDesks.splice(sourceIndex, 1);

    const updatedSource = { ...sourceDesk, groupName: targetDesk.groupName };
    const targetIndex = newDesks.findIndex((d) => d.id === targetDeskId);
    newDesks.splice(targetIndex, 0, updatedSource);

    saveLayout({
      ...layout,
      desks: newDesks,
      updatedAt: new Date().toISOString(),
    });
    setDraggedDeskId(null);
    setHoveredDeskTargetId(null);
    playSoftBeep();
  };

  const handleDeskDropOnGroupEnd = (targetGroupName: string, e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const sourceDeskId = e.dataTransfer.getData('application/x-desk-id') || draggedDeskId;
    if (!sourceDeskId) return;

    const sourceDesk = layout.desks.find((d) => d.id === sourceDeskId);
    if (!sourceDesk) return;

    const newDesks = layout.desks.filter((d) => d.id !== sourceDeskId);
    newDesks.push({ ...sourceDesk, groupName: targetGroupName });

    saveLayout({
      ...layout,
      desks: newDesks,
      updatedAt: new Date().toISOString(),
    });
    setDraggedDeskId(null);
    setHoveredGroupTarget(null);
    playSoftBeep();
  };

  // Group Management Handlers (Add, Rename, Delete Dãy)
  const handleOpenAddGroupModal = () => {
    setGroupModalMode('add');
    setGroupInputName(`Dãy ${existingGroupNames.length + 1}`);
    setIsGroupModalOpen(true);
  };

  const handleOpenRenameGroupModal = (oldName: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setGroupModalMode('rename');
    setGroupOldName(oldName);
    setGroupInputName(oldName);
    setIsGroupModalOpen(true);
  };

  const handleGroupModalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const name = groupInputName.trim();
    if (!name) return;

    if (groupModalMode === 'add') {
      const newId = `desk-grp-${Date.now()}`;
      const newDesk: DeskPosition = {
        id: newId,
        label: `Bàn ${layout.desks.length + 1}`,
        row: 0,
        col: 0,
        groupName: name,
        seatCapacity: 2,
        seatStudentIds: [null, null],
      };
      saveLayout({
        ...layout,
        desks: [...layout.desks, newDesk],
        updatedAt: new Date().toISOString(),
      });
    } else if (groupModalMode === 'rename') {
      const newDesks = layout.desks.map((d) =>
        d.groupName === groupOldName ? { ...d, groupName: name } : d
      );
      saveLayout({
        ...layout,
        desks: newDesks,
        updatedAt: new Date().toISOString(),
      });
    }

    setIsGroupModalOpen(false);
    playSoftBeep();
  };

  const handleDeleteGroup = (groupName: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const desksInGroup = layout.desks.filter((d) => d.groupName === groupName);
    const totalStudentsInGroup = desksInGroup.reduce(
      (acc, d) => acc + d.seatStudentIds.filter(Boolean).length,
      0
    );

    const msg = totalStudentsInGroup > 0
      ? `Xóa "${groupName}" (${desksInGroup.length} bàn, ${totalStudentsInGroup} học sinh)? Các em sẽ được chuyển về danh sách Chưa Xếp Chỗ.`
      : `Xóa "${groupName}" (${desksInGroup.length} bàn)?`;

    if (!window.confirm(msg)) return;

    const newDesks = layout.desks.filter((d) => d.groupName !== groupName);
    saveLayout({
      ...layout,
      desks: newDesks,
      updatedAt: new Date().toISOString(),
    });
    playSoftBeep();
  };

  // 9. Assign Student to Seat (handles new placement or swap between seats)
  const handleAssignStudentToSeat = (deskId: string, seatIndex: number, studentId: string) => {
    // Find if the target seat already has a student (for swapping)
    const targetDesk = layout.desks.find((d) => d.id === deskId);
    const existingStudentAtTarget = targetDesk?.seatStudentIds[seatIndex] || null;

    const newDesks = layout.desks.map((d) => {
      const seats = [...d.seatStudentIds];
      // If student was sitting at this seat before, swap with existingStudentAtTarget
      for (let i = 0; i < seats.length; i++) {
        if (seats[i] === studentId) {
          seats[i] = existingStudentAtTarget;
        }
      }
      if (d.id === deskId) {
        seats[seatIndex] = studentId;
      }
      return { ...d, seatStudentIds: seats };
    });

    saveLayout({
      ...layout,
      desks: newDesks,
      updatedAt: new Date().toISOString(),
    });
    setActiveSelectedStudentId(null);
    setDraggedStudentId(null);
    setHoveredDropSeat(null);
    playSoftBeep();
  };

  // Helper: Remove student from seat
  const handleRemoveStudentFromSeat = (deskId: string, seatIndex: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const newDesks = layout.desks.map((d) => {
      if (d.id === deskId) {
        const nextSeats = [...d.seatStudentIds];
        nextSeats[seatIndex] = null;
        return { ...d, seatStudentIds: nextSeats };
      }
      return d;
    });

    saveLayout({
      ...layout,
      desks: newDesks,
      updatedAt: new Date().toISOString(),
    });
    playSoftBeep();
  };

  // 10. Random Student Picker State (Vòng quay may mắn / Spotlight)
  const [isRandomPicking, setIsRandomPicking] = useState(false);
  const [pickedStudent, setPickedStudent] = useState<Student | null>(null);
  const [spotlightDeskId, setSpotlightDeskId] = useState<string | null>(null);
  const [spotlightSeatIndex, setSpotlightSeatIndex] = useState<number | null>(null);

  const startRandomStudentPicker = () => {
    const seatedStudents: { desk: DeskPosition; seatIndex: number; student: Student }[] = [];
    layout.desks.forEach((d) => {
      d.seatStudentIds.forEach((id, idx) => {
        if (id) {
          const stu = students.find((s) => s.id === id);
          if (stu) {
            seatedStudents.push({ desk: d, seatIndex: idx, student: stu });
          }
        }
      });
    });

    if (seatedStudents.length === 0) {
      alert('Chưa có học sinh nào được xếp vào bàn học để gọi ngẫu nhiên!');
      return;
    }

    setIsRandomPicking(true);
    setPickedStudent(null);

    let counter = 0;
    const totalSteps = 22 + Math.floor(Math.random() * 8);
    let speed = 60;

    const runStep = () => {
      const randomItem = seatedStudents[Math.floor(Math.random() * seatedStudents.length)];
      setSpotlightDeskId(randomItem.desk.id);
      setSpotlightSeatIndex(randomItem.seatIndex);
      playRollTick();
      counter++;

      if (counter < totalSteps) {
        speed += 12;
        setTimeout(runStep, speed);
      } else {
        const winner = seatedStudents[Math.floor(Math.random() * seatedStudents.length)];
        setSpotlightDeskId(winner.desk.id);
        setSpotlightSeatIndex(winner.seatIndex);
        setPickedStudent(winner.student);
        playWinnerFanfare();
        setIsRandomPicking(false);
      }
    };

    runStep();
  };

  // Sync Attendance status
  const handleSetAttendanceStatus = (
    studentId: string,
    status: AttendanceStatus,
    e?: React.MouseEvent
  ) => {
    if (e) e.stopPropagation();
    playSoftBeep();

    updateStudentAttitude(studentId, (prev) => ({
      ...prev,
      attendanceStatus: status,
      lastUpdated: new Date().toISOString(),
    }));

    const existingDraft = useStore.getState().drafts[studentId] || {};
    const todayDay = new Date().getDate();
    let attendedDays = [...(existingDraft.attendedDays || [])];

    if (status === 'present' || status === 'late') {
      const idx = attendedDays.findIndex((r) => r.day === todayDay);
      if (idx >= 0) {
        attendedDays[idx] = {
          ...attendedDays[idx],
          isAbsent: false,
          note: status === 'late' ? 'Đi muộn' : attendedDays[idx].note,
        };
      } else {
        attendedDays.push({
          day: todayDay,
          homework: 'none',
          isAbsent: false,
          note: status === 'late' ? 'Đi muộn' : undefined,
          timestamp: new Date().toISOString(),
        });
      }
    } else if (status === 'absent') {
      const idx = attendedDays.findIndex((r) => r.day === todayDay);
      if (idx >= 0) {
        attendedDays[idx] = {
          ...attendedDays[idx],
          isAbsent: true,
          note: 'Vắng mặt',
        };
      } else {
        attendedDays.push({
          day: todayDay,
          homework: 'none',
          isAbsent: true,
          note: 'Vắng mặt',
          timestamp: new Date().toISOString(),
        });
      }
    } else if (status === 'unmarked') {
      attendedDays = attendedDays.filter((r) => r.day !== todayDay);
    }

    updateDraft(studentId, {
      ...existingDraft,
      attendedDays,
    });
  };

  // Add Bonus Star
  const handleAddStar = (studentId: string, count: number = 1, e?: React.MouseEvent) => {
    if (e) {
      e.stopPropagation();
      triggerFloatingStar(e, `+${count} Sao`);
    }
    playStarChime();

    updateStudentAttitude(studentId, (prev) => {
      const nextStars = Math.max(0, prev.stars + count);
      return {
        ...prev,
        stars: nextStars,
        lastUpdated: new Date().toISOString(),
      };
    });
  };

  // Toggle attitude badge
  const handleToggleBadge = (studentId: string, badge: AttitudeBadge) => {
    playSoftBeep();
    updateStudentAttitude(studentId, (prev) => {
      const exists = prev.badges.includes(badge.id);
      const newBadges = exists
        ? prev.badges.filter((b) => b !== badge.id)
        : [...prev.badges, badge.id];

      const starDiff = exists ? -badge.points : badge.points;
      const newStars = Math.max(0, prev.stars + starDiff);

      let newNotes = [...prev.quickNotes];
      if (!exists && !newNotes.includes(badge.label)) {
        newNotes.push(badge.label);
      } else if (exists) {
        newNotes = newNotes.filter((n) => n !== badge.label);
      }

      return {
        ...prev,
        badges: newBadges,
        stars: newStars,
        quickNotes: newNotes,
        lastUpdated: new Date().toISOString(),
      };
    });
  };

  // Auto assign unassigned students
  const handleAutoAssign = () => {
    const unassigned = [...unassignedStudents];
    if (unassigned.length === 0) {
      alert('Tất cả học sinh trong lớp đã có chỗ ngồi!');
      return;
    }

    const newDesks = layout.desks.map((desk) => {
      const newSeats = [...desk.seatStudentIds];
      for (let i = 0; i < desk.seatCapacity; i++) {
        if (!newSeats[i] && unassigned.length > 0) {
          const nextStu = unassigned.shift()!;
          newSeats[i] = nextStu.id;
        }
      }
      return { ...desk, seatStudentIds: newSeats };
    });

    saveLayout({
      ...layout,
      desks: newDesks,
      updatedAt: new Date().toISOString(),
    });
    playSoftBeep();
  };

  // Reset/Clear all assignments
  const handleClearAllSeats = () => {
    if (!window.confirm('Thầy cô có chắc chắn muốn xóa toàn bộ học sinh khỏi sơ đồ để xếp lại từ đầu?')) {
      return;
    }
    const newDesks = layout.desks.map((d) => ({
      ...d,
      seatStudentIds: Array(d.seatCapacity).fill(null),
    }));
    saveLayout({
      ...layout,
      desks: newDesks,
      updatedAt: new Date().toISOString(),
    });
  };

  // Mark all seated students as "Present"
  const handleMarkAllPresent = () => {
    assignedStudentIds.forEach((id) => {
      handleSetAttendanceStatus(id, 'present');
    });
    alert(`Đã điểm danh "Có mặt" cho ${assignedStudentIds.size} học sinh đang ngồi bàn!`);
  };

  // Statistics
  const totalDesks = layout.desks.length;
  const totalCapacity = layout.desks.reduce((acc, d) => acc + d.seatCapacity, 0);
  const totalSeated = assignedStudentIds.size;
  const sessionList = Object.values(sessionData) as StudentSessionAttitude[];
  const presentCount = sessionList.filter((s) => s.attendanceStatus === 'present').length;
  const absentCount = sessionList.filter((s) => s.attendanceStatus === 'absent').length;
  const lateCount = sessionList.filter((s) => s.attendanceStatus === 'late').length;
  const totalStarsInClass = sessionList.reduce((acc, s) => acc + (s.stars || 0), 0);

  const activeSelectedStudentObj = useMemo(() => {
    return activeSelectedStudentId ? students.find((s) => s.id === activeSelectedStudentId) : null;
  }, [activeSelectedStudentId, students]);

  // Show "Coming Soon / Đang Phát Triển" screen if deployed or simulating production (and not unlocked)
  const isComingSoonActive = (!isDev || simulateProdView) && !isUnlockedInProd;

  if (isComingSoonActive) {
    return (
      <div className="space-y-4">
        {/* Dev Environment Notice & Simulator Bar */}
        {isDev && (
          <div className="bg-amber-500/10 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 rounded-2xl p-3 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200 font-bold">
              <span className="font-black text-amber-600">[DEV]</span>
              <span>
                <strong>Môi Trường Google AI Studio:</strong> Đang xem thử giao diện <em>"Đang phát triển"</em> của bản Web khi Deploy.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSimulateProdView(false)}
              className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-black text-xs cursor-pointer active:scale-95 transition-all shadow-xs shrink-0"
            >
              Quay Lại Chế Độ Thiết Kế ➔
            </button>
          </div>
        )}

        {/* Coming Soon Main Card */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-10 shadow-xs text-center relative overflow-hidden">
          <div className="max-w-2xl mx-auto space-y-6">
            {/* Status Badge */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-xs font-black uppercase tracking-wider">
              <span className="w-2 h-2 rounded-full bg-indigo-500 animate-ping" />
              Tính Năng Đang Phát Triển (Coming Soon)
            </div>

            {/* Title & Description */}
            <div className="space-y-3">
              <div className="w-16 h-16 rounded-3xl bg-indigo-600 text-white text-xl font-black flex items-center justify-center mx-auto shadow-lg shadow-indigo-600/20">
                SƠ ĐỒ
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
                Sơ Đồ Bàn Học & Điểm Danh Trực Quan
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Hệ thống quản lý sơ đồ lớp học, kéo thả xếp chỗ ngồi thông minh và tương tác điểm danh trực quan tại bàn đang được hoàn thiện các khâu tối ưu cuối cùng.
              </p>
            </div>

            {/* Upcoming Feature Highlights */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left pt-2">
              <div className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-3.5 space-y-1">
                <div className="font-black text-xs text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <span className="text-indigo-600 font-bold">+</span> Tùy Biến Bàn Học Tự Do
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                  Tự do thêm bàn, đổi dãy, dời thứ tự bàn và chỉnh số ghế theo thực tế phòng học.
                </p>
              </div>

              <div className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-3.5 space-y-1">
                <div className="font-black text-xs text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <span className="text-amber-500 font-bold">⚡</span> Kéo Thả & Xếp Chỗ 1 Chạm
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                  Kéo thả học sinh vào ghế trống hoặc chạm chọn để xếp chỗ nhanh chóng.
                </p>
              </div>

              <div className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-3.5 space-y-1">
                <div className="font-black text-xs text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <span className="text-emerald-600 font-bold">✓</span> Điểm Danh & Thưởng Sao
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                  Đánh dấu Có mặt, Vắng, Muộn và tặng sao phát biểu trực tiếp trên từng bàn học.
                </p>
              </div>

              <div className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 rounded-2xl p-3.5 space-y-1">
                <div className="font-black text-xs text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <span className="text-purple-600 font-bold">[QUAY]</span> Gọi Học Sinh Ngẫu Nhiên
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                  Vòng quay may mắn gọi tên học sinh lên bảng kiểm tra bài cũ kịch tính, sôi nổi.
                </p>
              </div>
            </div>

            {/* Actions */}
            <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setIsUnlockedInProd(true)}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs shadow-md shadow-indigo-600/20 active:scale-95 cursor-pointer transition-all"
              >
                Mở Trải Nghiệm Bản Thử Nghiệm (BETA)
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 print:p-0 print:space-y-2">
      {/* Floating Star Chime Animations */}
      {floatingStars.map((star) => (
        <motion.div
          key={star.id}
          initial={{ opacity: 1, y: 0, scale: 0.8 }}
          animate={{ opacity: 0, y: -60, scale: 1.4 }}
          transition={{ duration: 1, ease: 'easeOut' }}
          style={{ left: star.x, top: star.y }}
          className="fixed z-99 pointer-events-none text-amber-500 font-black text-base drop-shadow-md flex items-center gap-1"
        >
          {star.text}
        </motion.div>
      ))}

      {/* Top Header & Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 sm:p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Class Selection & Title */}
        <div className="flex items-center gap-3 flex-wrap">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-black text-xs shrink-0 shadow-xs uppercase">
            BÀN
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs uppercase font-black tracking-wider text-indigo-600 dark:text-indigo-400">
                Sơ Đồ Lớp Học & Điểm Danh
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live In-Class
              </span>
            </div>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="text-xs text-slate-500 font-bold hidden sm:inline">Lớp Học:</span>
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-1 text-xs font-black text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
              >
                {classesList.map((c) => (
                  <option key={c} value={c}>
                    {c} ({students.filter((s) => s.className === c).length} HS)
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Mode Switcher & Top Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap justify-end">
          {/* Mode Switch Tabs */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-black">
            <button
              type="button"
              onClick={() => {
                setActiveMode('live');
                setActiveSelectedStudentId(null);
              }}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                activeMode === 'live'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              ⚡ Lên Lớp & Điểm Danh
            </button>
            <button
              type="button"
              onClick={() => setActiveMode('edit')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                activeMode === 'edit'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              Tùy Chỉnh Sơ Đồ
            </button>
          </div>

          {/* Quick Attendance */}
          <button
            type="button"
            onClick={handleMarkAllPresent}
            className="px-3 py-1.5 rounded-xl font-black text-xs bg-emerald-600 hover:bg-emerald-500 text-white shadow-xs cursor-pointer active:scale-95 transition-all"
            title="Đánh dấu tất cả học sinh đang ngồi bàn là Có mặt"
          >
            ✓ Có Mặt Hết
          </button>

          {/* Random Student Picker Button */}
          <button
            type="button"
            disabled={isRandomPicking}
            onClick={startRandomStudentPicker}
            className="px-3 py-1.5 rounded-xl font-black text-xs bg-purple-600 hover:bg-purple-500 text-white shadow-xs cursor-pointer active:scale-95 transition-all disabled:opacity-50"
            title="Gọi ngẫu nhiên 1 học sinh lên bảng kiểm tra bài cũ"
          >
            Gọi Ngẫu Nhiên
          </button>

          {/* Print Button */}
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3 py-1.5 rounded-xl font-bold text-xs bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 cursor-pointer active:scale-95"
            title="In sơ đồ lớp học ra giấy A4"
          >
            In Sơ Đồ
          </button>
        </div>
      </div>

      {/* Summary KPI Counters */}
      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2 sm:gap-3 text-xs">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 flex items-center justify-between">
          <span className="text-slate-500 font-bold">Tổng Sĩ Số:</span>
          <span className="font-black text-slate-800 dark:text-slate-100 text-sm">
            {classStudents.length} HS
          </span>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 flex items-center justify-between">
          <span className="text-slate-500 font-bold">Đã Xếp Chỗ:</span>
          <span className="font-black text-indigo-600 dark:text-indigo-400 text-sm">
            {totalSeated}/{totalCapacity} chỗ
          </span>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-900/60 rounded-xl p-2.5 flex items-center justify-between bg-emerald-50/40 dark:bg-emerald-950/20">
          <span className="text-emerald-700 dark:text-emerald-300 font-bold">✓ Có Mặt:</span>
          <span className="font-black text-emerald-600 dark:text-emerald-400 text-sm">
            {presentCount}
          </span>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-900/60 rounded-xl p-2.5 flex items-center justify-between bg-amber-50/40 dark:bg-amber-950/20">
          <span className="text-amber-700 dark:text-amber-300 font-bold">🟡 Đi Muộn:</span>
          <span className="font-black text-amber-600 dark:text-amber-400 text-sm">
            {lateCount}
          </span>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/60 rounded-xl p-2.5 flex items-center justify-between bg-rose-50/40 dark:bg-rose-950/20">
          <span className="text-rose-700 dark:text-rose-300 font-bold">✕ Vắng Mặt:</span>
          <span className="font-black text-rose-600 dark:text-rose-400 text-sm">
            {absentCount}
          </span>
        </div>
        <div className="bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-800 rounded-xl p-2.5 flex items-center justify-between bg-amber-50/60 dark:bg-amber-950/40">
          <span className="text-amber-800 dark:text-amber-200 font-bold">Sao Tích Lũy:</span>
          <span className="font-black text-amber-600 dark:text-amber-400 text-sm">
            +{totalStarsInClass}
          </span>
        </div>
      </div>

      {/* Edit Mode Toolbar */}
      {activeMode === 'edit' && (
        <div className="bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 rounded-2xl p-3 sm:p-4 flex flex-col gap-3 text-xs">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            {/* Quick Layout Presets */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[11px] font-black uppercase text-indigo-900 dark:text-indigo-200 mr-1">
                Sơ Đồ Mẫu:
              </span>
              <button
                type="button"
                onClick={() => applyPresetLayout('2_rows')}
                className="bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-50 font-black px-3 py-1.5 rounded-xl cursor-pointer active:scale-95 transition-all shadow-2xs"
                title="Sơ đồ 2 Dãy bàn bên Trái và Phải"
              >
                2 Dãy (Trái - Phải)
              </button>
              <button
                type="button"
                onClick={() => applyPresetLayout('3_rows')}
                className="bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-50 font-black px-3 py-1.5 rounded-xl cursor-pointer active:scale-95 transition-all shadow-2xs"
                title="Sơ đồ 3 Dãy tiêu chuẩn (Trái - Giữa - Phải)"
              >
                3 Dãy (Tiêu Chuẩn)
              </button>
              <button
                type="button"
                onClick={() => applyPresetLayout('4_rows')}
                className="bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-50 font-black px-3 py-1.5 rounded-xl cursor-pointer active:scale-95 transition-all shadow-2xs"
                title="Sơ đồ 4 Dãy"
              >
                4 Dãy
              </button>
              <button
                type="button"
                onClick={() => applyPresetLayout('4_groups')}
                className="bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-50 font-black px-3 py-1.5 rounded-xl cursor-pointer active:scale-95 transition-all shadow-2xs"
                title="Sơ đồ 4 Tổ / Nhóm học tập ghép bàn 4 chỗ"
              >
                4 Tổ / Nhóm
              </button>
            </div>

            {/* Layout Action Buttons */}
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={handleOpenAddGroupModal}
                className="bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-700 hover:bg-indigo-50 font-black px-3 py-1.5 rounded-xl active:scale-95 cursor-pointer transition-all shadow-2xs"
              >
                + Thêm Dãy
              </button>
              <button
                type="button"
                onClick={() => handleOpenAddDeskModal()}
                className="bg-indigo-600 hover:bg-indigo-500 text-white font-black px-3.5 py-1.5 rounded-xl shadow-xs active:scale-95 cursor-pointer transition-all"
              >
                + Thêm Bàn
              </button>
              <button
                type="button"
                onClick={handleAutoAssign}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-black px-3 py-1.5 rounded-xl active:scale-95 cursor-pointer transition-all shadow-xs"
              >
                ⚡ Xếp Hết
              </button>
              <button
                type="button"
                onClick={handleClearAllSeats}
                className="bg-white dark:bg-slate-900 text-rose-600 dark:text-rose-400 border border-rose-200 dark:border-rose-800 hover:bg-rose-50 font-bold px-3 py-1.5 rounded-xl active:scale-95 cursor-pointer transition-all"
              >
                ✕ Xóa Xếp Chỗ
              </button>
            </div>
          </div>

          <div className="text-[11px] text-indigo-900 dark:text-indigo-200 font-semibold bg-white/80 dark:bg-slate-900/80 px-3 py-1.5 rounded-lg border border-indigo-100 dark:border-indigo-900 flex items-center justify-between gap-2 flex-wrap">
            <span>
              💡 <strong>Mẹo di chuyển:</strong> Kéo giữ phần tiêu đề bàn <span className="bg-indigo-100 dark:bg-indigo-950 px-1 py-0.5 rounded font-black text-indigo-700 dark:text-indigo-300">⋮⋮ Kéo Bàn</span> để đổi thứ tự hoặc dời sang Dãy khác tùy ý.
            </span>
            <span>Kéo học sinh vào ghế trống để xếp chỗ.</span>
          </div>
        </div>
      )}

      {/* Active 1-Click Placement Banner */}
      {activeSelectedStudentObj && (
        <div className="bg-amber-500 text-slate-950 font-black px-4 py-2.5 rounded-xl text-xs flex items-center justify-between shadow-md animate-pulse">
          <div className="flex items-center gap-2">
            <span>ĐANG CHỌN:</span>
            <span className="bg-slate-950 text-white px-2 py-0.5 rounded-md">
              {activeSelectedStudentObj.name}
            </span>
            <span>➔ Bấm vào bất kỳ ghế trống nào để xếp chỗ ngay!</span>
          </div>
          <button
            type="button"
            onClick={() => setActiveSelectedStudentId(null)}
            className="bg-slate-950/20 hover:bg-slate-950/40 text-slate-950 px-2 py-0.5 rounded-md text-[11px] cursor-pointer font-bold"
          >
            Hủy chọn ✕
          </button>
        </div>
      )}

      {/* Main Grid: Classroom Layout (Left) + Unassigned Tray (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left: Classroom Layout Board */}
        <div className="lg:col-span-9 space-y-4">
          {/* Blackboard / Teacher Podium Area */}
          <div className="bg-slate-900 text-slate-100 rounded-2xl p-3 sm:p-4 text-center shadow-xs border-2 border-slate-700 relative overflow-hidden">
            <div className="font-black tracking-widest text-xs uppercase text-slate-300">
              ════ BẢNG ĐEN & BỤC GIẢNG (ĐẦU LỚP) ════
            </div>
          </div>

          {/* Desks Columns (Side-by-Side Groups) */}
          {(() => {
            const groups = groupDesks(layout.desks);
            const numCols = groups.length;
            const gridClass =
              numCols === 1
                ? 'grid-cols-1'
                : numCols === 2
                  ? 'grid-cols-1 md:grid-cols-2'
                  : numCols === 3
                    ? 'grid-cols-1 md:grid-cols-3'
                    : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';

            return (
              <div className={`grid ${gridClass} gap-4 items-start`}>
                {groups.map((group) => {
                  const isHoveredGroupEnd = hoveredGroupTarget === group.name;

                  return (
                    <div
                      key={group.name}
                      className={`bg-slate-100/50 dark:bg-slate-900/40 border rounded-2xl p-3 flex flex-col gap-3 transition-all ${
                        isHoveredGroupEnd
                          ? 'border-indigo-500 ring-2 ring-indigo-500/30 bg-indigo-50/40 dark:bg-indigo-950/30'
                          : 'border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      {/* Dãy Header */}
                      <div className="flex items-center justify-between gap-1 border-b border-slate-200 dark:border-slate-800 pb-2">
                        <div className="min-w-0">
                          <span className="px-2.5 py-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-black uppercase tracking-wider text-slate-800 dark:text-slate-200 block truncate">
                            {group.name || 'Khu Vực Bàn Học'}
                          </span>
                          <span className="text-[10px] font-bold text-slate-400 block mt-0.5">
                            {group.desks.length} bàn • {group.desks.reduce((acc, d) => acc + d.seatCapacity, 0)} chỗ
                          </span>
                        </div>

                        {activeMode === 'edit' && (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => handleOpenRenameGroupModal(group.name, e)}
                              className="px-1.5 py-1 bg-white dark:bg-slate-800 hover:bg-slate-100 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-lg text-[10px] font-black cursor-pointer"
                              title="Đổi tên dãy này"
                            >
                              ✎ Sửa
                            </button>
                            <button
                              type="button"
                              onClick={(e) => handleDeleteGroup(group.name, e)}
                              className="w-6 h-6 bg-white dark:bg-slate-800 hover:bg-rose-50 hover:text-rose-600 text-slate-400 border border-slate-200 dark:border-slate-700 rounded-lg text-[10px] font-black flex items-center justify-center cursor-pointer"
                              title="Xóa cả dãy này"
                            >
                              ✕
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Stack of Desks in this Dãy (From Front to Back) */}
                      <div className="space-y-3">
                        {group.desks.map((desk) => {
                          const isSpotlightDesk = spotlightDeskId === desk.id;
                          const isDragged = draggedDeskId === desk.id;
                          const isDropTargetDesk = hoveredDeskTargetId === desk.id;

                          return (
                            <div
                              key={desk.id}
                              draggable={activeMode === 'edit'}
                              onDragStart={(e) => handleDeskDragStart(desk.id, e)}
                              onDragEnd={() => {
                                setDraggedDeskId(null);
                                setHoveredDeskTargetId(null);
                                setHoveredGroupTarget(null);
                              }}
                              onDragOver={(e) => {
                                if (draggedDeskId && draggedDeskId !== desk.id) {
                                  e.preventDefault();
                                  e.dataTransfer.dropEffect = 'move';
                                  setHoveredDeskTargetId(desk.id);
                                }
                              }}
                              onDragLeave={() => {
                                if (hoveredDeskTargetId === desk.id) {
                                  setHoveredDeskTargetId(null);
                                }
                              }}
                              onDrop={(e) => {
                                if (draggedDeskId && draggedDeskId !== desk.id) {
                                  handleDeskDropOnDesk(desk.id, e);
                                }
                              }}
                              className={`bg-white dark:bg-slate-900 border rounded-2xl p-3 shadow-xs transition-all duration-200 flex flex-col gap-2.5 ${
                                isDragged
                                  ? 'opacity-40 scale-95 border-dashed border-indigo-400'
                                  : isDropTargetDesk
                                    ? 'border-2 border-dashed border-indigo-500 ring-4 ring-indigo-500/30 scale-102 bg-indigo-50/50 dark:bg-indigo-950/40'
                                    : isSpotlightDesk
                                      ? 'border-purple-500 ring-4 ring-purple-500/30 scale-102 bg-purple-50/50 dark:bg-purple-950/30'
                                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                              }`}
                            >
                              {/* Desk Header / Label with Move & Drag Handle */}
                              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80 pb-1.5 text-xs">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  {activeMode === 'edit' && (
                                    <span
                                      className="cursor-grab active:cursor-grabbing text-slate-400 hover:text-indigo-600 font-black text-xs select-none bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded"
                                      title="Kéo thả để dời vị trí hoặc chuyển dãy"
                                    >
                                      ⋮⋮
                                    </span>
                                  )}
                                  <span className="font-black text-slate-800 dark:text-slate-200 truncate">
                                    {desk.label}
                                  </span>
                                </div>

                                <div className="flex items-center gap-1">
                                  <span className="text-[10px] font-bold text-slate-400 mr-1">
                                    {desk.seatStudentIds.filter(Boolean).length}/{desk.seatCapacity} HS
                                  </span>

                                  {activeMode === 'edit' && (
                                    <div className="flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={(e) => handleMoveDesk(desk.id, 'up', e)}
                                        className="w-5 h-5 rounded flex items-center justify-center font-bold text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-800 cursor-pointer"
                                        title="Dời lên"
                                      >
                                        ▲
                                      </button>
                                      <button
                                        type="button"
                                        onClick={(e) => handleMoveDesk(desk.id, 'down', e)}
                                        className="w-5 h-5 rounded flex items-center justify-center font-bold text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-800 cursor-pointer"
                                        title="Dời xuống"
                                      >
                                        ▼
                                      </button>

                                      {/* Switch Group Selector Dropdown */}
                                      <div className="relative group/grp">
                                        <button
                                          type="button"
                                          className="w-5 h-5 rounded flex items-center justify-center font-bold text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-800 cursor-pointer"
                                          title="Chuyển sang dãy khác"
                                        >
                                          ⇄
                                        </button>
                                        <div className="absolute right-0 top-full mt-1 hidden group-hover/grp:flex flex-col bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xl rounded-xl p-1 z-30 min-w-[160px]">
                                          <span className="text-[9px] font-black uppercase text-slate-400 px-2 py-1">
                                            Chuyển sang dãy:
                                          </span>
                                          {existingGroupNames.map((gName) => (
                                            <button
                                              key={gName}
                                              type="button"
                                              onClick={(e) => handleMoveDeskToGroup(desk.id, gName, e)}
                                              className={`text-left text-xs px-2 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                                                desk.groupName === gName
                                                  ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
                                                  : 'hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300'
                                              }`}
                                            >
                                              {desk.groupName === gName && '✓ '} {gName}
                                            </button>
                                          ))}
                                        </div>
                                      </div>

                                      <button
                                        type="button"
                                        onClick={(e) => handleOpenEditDeskModal(desk, e)}
                                        className="px-1.5 py-0.5 rounded text-[11px] font-bold text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-800 cursor-pointer"
                                        title="Sửa tên bàn / số chỗ"
                                      >
                                        Sửa
                                      </button>
                                      <button
                                        type="button"
                                        onClick={(e) => handleDeleteDesk(desk.id, e)}
                                        className="w-5 h-5 rounded flex items-center justify-center font-bold text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                                        title="Xóa bàn này"
                                      >
                                        ✕
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* Seats Grid */}
                              <div
                                className={`grid gap-2 ${
                                  desk.seatCapacity === 1
                                    ? 'grid-cols-1'
                                    : desk.seatCapacity === 3
                                      ? 'grid-cols-3'
                                      : desk.seatCapacity >= 4
                                        ? 'grid-cols-2'
                                        : 'grid-cols-2'
                                }`}
                              >
                                {Array.from({ length: desk.seatCapacity }).map((_, seatIdx) => {
                                  const studentId = desk.seatStudentIds[seatIdx];
                                  const student = studentId ? students.find((s) => s.id === studentId) : null;
                                  const attitude = studentId ? sessionData[studentId] : null;
                                  const isSpotlightSeat = isSpotlightDesk && spotlightSeatIndex === seatIdx;
                                  const isDropHover =
                                    hoveredDropSeat?.deskId === desk.id && hoveredDropSeat?.seatIndex === seatIdx;

                                  return (
                                    <div
                                      key={seatIdx}
                                      draggable={Boolean(student)}
                                      onDragStart={(e) => {
                                        if (student) {
                                          setDraggedStudentId(student.id);
                                          e.dataTransfer.setData('text/plain', student.id);
                                          e.dataTransfer.effectAllowed = 'move';
                                        }
                                      }}
                                      onDragEnd={() => {
                                        setDraggedStudentId(null);
                                        setHoveredDropSeat(null);
                                      }}
                                      onDragOver={(e) => {
                                        if (draggedStudentId) {
                                          e.preventDefault();
                                          e.dataTransfer.dropEffect = 'move';
                                        }
                                      }}
                                      onDragEnter={(e) => {
                                        if (draggedStudentId) {
                                          e.preventDefault();
                                          setHoveredDropSeat({ deskId: desk.id, seatIndex: seatIdx });
                                        }
                                      }}
                                      onDragLeave={() => {
                                        setHoveredDropSeat(null);
                                      }}
                                      onDrop={(e) => {
                                        if (draggedStudentId) {
                                          e.preventDefault();
                                          e.stopPropagation();
                                          const droppedId = e.dataTransfer.getData('text/plain') || draggedStudentId;
                                          if (droppedId) {
                                            handleAssignStudentToSeat(desk.id, seatIdx, droppedId);
                                          }
                                        }
                                      }}
                                      onClick={() => {
                                        if (activeSelectedStudentId) {
                                          handleAssignStudentToSeat(desk.id, seatIdx, activeSelectedStudentId);
                                          return;
                                        }

                                        setSelectedSeatDetail({
                                          deskId: desk.id,
                                          seatIndex: seatIdx,
                                          studentId: student?.id || null,
                                        });
                                      }}
                                      className={`relative rounded-xl p-2 border transition-all cursor-pointer flex flex-col justify-between min-h-[90px] select-none ${
                                        isSpotlightSeat
                                          ? 'bg-purple-600 text-white border-purple-500 shadow-md scale-105 animate-pulse'
                                          : isDropHover
                                            ? 'bg-indigo-100 dark:bg-indigo-950 border-2 border-dashed border-indigo-500 ring-2 ring-indigo-500/40 scale-102'
                                            : student
                                              ? attitude?.attendanceStatus === 'absent'
                                                ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-900'
                                                : attitude?.attendanceStatus === 'late'
                                                  ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 dark:border-amber-900'
                                                  : attitude?.attendanceStatus === 'present'
                                                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-900'
                                                    : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 hover:border-indigo-300'
                                              : 'bg-slate-100/60 dark:bg-slate-950/50 border-2 border-dashed border-slate-300 dark:border-slate-800 hover:bg-indigo-50/50 hover:border-indigo-400'
                                      }`}
                                    >
                                      {student ? (
                                        <>
                                          {/* Seat Top: Initial Avatar + Name + Quick Remove Button */}
                                          <div className="flex items-start justify-between gap-1 min-w-0">
                                            <div className="flex items-center gap-1.5 min-w-0">
                                              <div
                                                className={`w-6 h-6 rounded-md flex items-center justify-center font-black text-xs shrink-0 ${
                                                  attitude?.attendanceStatus === 'absent'
                                                    ? 'bg-rose-200 text-rose-900'
                                                    : attitude?.attendanceStatus === 'late'
                                                      ? 'bg-amber-200 text-amber-900'
                                                      : attitude?.attendanceStatus === 'present'
                                                        ? 'bg-emerald-200 text-emerald-900'
                                                        : 'bg-indigo-100 text-indigo-900'
                                                }`}
                                              >
                                                {student.name.charAt(0).toUpperCase()}
                                              </div>
                                              <div className="min-w-0">
                                                <p
                                                  className={`text-xs font-black truncate leading-tight ${
                                                    isSpotlightSeat
                                                      ? 'text-white'
                                                      : 'text-slate-800 dark:text-slate-100'
                                                  }`}
                                                  title={student.name}
                                                >
                                                  {student.name}
                                                </p>
                                                <span className="text-[9px] text-slate-400 font-bold block truncate">
                                                  Ghế {seatIdx + 1}
                                                </span>
                                              </div>
                                            </div>

                                            {/* Quick Unseat button */}
                                            <button
                                              type="button"
                                              onClick={(e) => handleRemoveStudentFromSeat(desk.id, seatIdx, e)}
                                              className="text-slate-400 hover:text-rose-600 font-black text-xs px-1 rounded hover:bg-rose-50 cursor-pointer"
                                              title="Bỏ xếp chỗ học sinh này"
                                            >
                                              ✕
                                            </button>
                                          </div>

                                          {/* Middle: Stars & Badges Display */}
                                          <div className="flex items-center gap-1 flex-wrap my-1">
                                            {attitude && attitude.stars > 0 && (
                                              <span className="px-1.5 py-0.2 rounded bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 font-black text-[10px]">
                                                +{attitude.stars} Sao
                                              </span>
                                            )}
                                            {attitude?.badges?.map((badgeId) => {
                                              const badge = PRESET_ATTITUDE_BADGES.find((b) => b.id === badgeId);
                                              return badge ? (
                                                <span key={badgeId} title={badge.label} className="text-[10px] font-bold bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded text-slate-700 dark:text-slate-300">
                                                  {badge.label}
                                                </span>
                                              ) : null;
                                            })}
                                          </div>

                                          {/* Bottom: 1-Click Interactive Attendance & Plus Star Controls */}
                                          <div className="flex items-center justify-between gap-1 pt-1 border-t border-slate-200/60 dark:border-slate-700/60">
                                            {/* Quick Attendance Buttons */}
                                            <div className="flex items-center gap-1">
                                              <button
                                                type="button"
                                                onClick={(e) =>
                                                  handleSetAttendanceStatus(
                                                    student.id,
                                                    attitude?.attendanceStatus === 'present'
                                                      ? 'unmarked'
                                                      : 'present',
                                                    e
                                                  )
                                                }
                                                className={`w-5 h-5 rounded flex items-center justify-center text-[10px] font-black cursor-pointer transition-transform active:scale-90 ${
                                                  attitude?.attendanceStatus === 'present'
                                                    ? 'bg-emerald-600 text-white shadow-xs'
                                                    : 'bg-slate-200 dark:bg-slate-700 text-slate-500 hover:bg-emerald-100 hover:text-emerald-700'
                                                }`}
                                                title="Có mặt"
                                              >
                                                ✓
                                              </button>
                                              <button
                                                type="button"
                                                onClick={(e) =>
                                                  handleSetAttendanceStatus(
                                                    student.id,
                                                    attitude?.attendanceStatus === 'absent'
                                                      ? 'unmarked'
                                                      : 'absent',
                                                    e
                                                  )
                                                }
                                                className={`w-5 h-5 rounded flex items-center justify-center text-[10px] font-black cursor-pointer transition-transform active:scale-90 ${
                                                  attitude?.attendanceStatus === 'absent'
                                                    ? 'bg-rose-600 text-white shadow-xs'
                                                    : 'bg-slate-200 dark:bg-slate-700 text-slate-500 hover:bg-rose-100 hover:text-rose-700'
                                                }`}
                                                title="Vắng mặt"
                                              >
                                                ✕
                                              </button>
                                              <button
                                                type="button"
                                                onClick={(e) =>
                                                  handleSetAttendanceStatus(
                                                    student.id,
                                                    attitude?.attendanceStatus === 'late'
                                                      ? 'unmarked'
                                                      : 'late',
                                                    e
                                                  )
                                                }
                                                className={`w-5 h-5 rounded flex items-center justify-center text-[9px] font-black cursor-pointer transition-transform active:scale-90 ${
                                                  attitude?.attendanceStatus === 'late'
                                                    ? 'bg-amber-500 text-white shadow-xs'
                                                    : 'bg-slate-200 dark:bg-slate-700 text-slate-500 hover:bg-amber-100 hover:text-amber-700'
                                                }`}
                                                title="Đi muộn"
                                              >
                                                M
                                              </button>
                                            </div>

                                            {/* Quick +1 Star */}
                                            <button
                                              type="button"
                                              onClick={(e) => handleAddStar(student.id, 1, e)}
                                              className="px-1.5 py-0.5 rounded bg-amber-500 hover:bg-amber-400 text-white font-black text-[10px] shadow-xs cursor-pointer active:scale-90 transition-all"
                                              title="Thưởng +1 Sao phát biểu"
                                            >
                                              +1 Sao
                                            </button>
                                          </div>
                                        </>
                                      ) : (
                                        /* Empty Seat Placeholder */
                                        <div className="flex flex-col items-center justify-center h-full text-slate-400 dark:text-slate-500 py-3 text-center">
                                          <span className="text-sm font-black">+</span>
                                          <span className="text-[10px] font-bold">
                                            {activeSelectedStudentId ? 'Bấm để xếp vào' : `Ghế ${seatIdx + 1} trống`}
                                          </span>
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Drop Zone at bottom of Dãy or Add Desk Button */}
                      {activeMode === 'edit' && (
                        <div
                          onDragOver={(e) => {
                            if (draggedDeskId) {
                              e.preventDefault();
                              e.dataTransfer.dropEffect = 'move';
                              setHoveredGroupTarget(group.name);
                            }
                          }}
                          onDragLeave={() => {
                            if (hoveredGroupTarget === group.name) {
                              setHoveredGroupTarget(null);
                            }
                          }}
                          onDrop={(e) => {
                            if (draggedDeskId) {
                              handleDeskDropOnGroupEnd(group.name, e);
                            }
                          }}
                          onClick={() => handleOpenAddDeskModal(group.name)}
                          className={`rounded-2xl border-2 border-dashed p-3 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-1 ${
                            isHoveredGroupEnd
                              ? 'border-indigo-500 bg-indigo-100/70 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 scale-102 ring-2 ring-indigo-500/40'
                              : 'border-slate-300 dark:border-slate-700 hover:border-indigo-400 hover:bg-indigo-50/50 dark:hover:bg-slate-800/50 text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          <span className="text-xs font-black">
                            {draggedDeskId ? '⬇ Thả bàn vào cuối dãy này' : '+ Thêm Bàn vào Dãy này'}
                          </span>
                          <span className="text-[10px] text-slate-400 font-bold">
                            {draggedDeskId ? 'Hoặc thả đè lên bàn khác để đổi chỗ' : 'Bấm để thêm 1 bàn 2 chỗ'}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </div>

        {/* Right: Unassigned Students Tray */}
        <div className="lg:col-span-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs flex flex-col gap-3 sticky top-4 max-h-[85vh] overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
            <div>
              <span className="text-[10px] font-black uppercase text-indigo-500 block">
                Danh Sách Học Sinh
              </span>
              <h4 className="text-xs font-black text-slate-800 dark:text-slate-100">
                Chưa Xếp Chỗ ({unassignedStudents.length})
              </h4>
            </div>
            {unassignedStudents.length > 0 && (
              <button
                type="button"
                onClick={handleAutoAssign}
                className="text-[11px] font-black text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 px-2 py-1 rounded-lg hover:bg-indigo-100 cursor-pointer"
              >
                ⚡ Xếp Hết
              </button>
            )}
          </div>

          {/* List of unassigned students (Draggable or Click to Select) */}
          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 custom-scrollbar">
            {unassignedStudents.length === 0 ? (
              <div className="text-center py-8 text-slate-400 text-xs font-bold space-y-1">
                <span className="text-sm font-black text-emerald-600 block">[HOÀN TẤT]</span>
                <p>Tất cả học sinh lớp {selectedClass} đã được xếp bàn đầy đủ.</p>
              </div>
            ) : (
              unassignedStudents.map((stu) => {
                const isSelectedForPlacement = activeSelectedStudentId === stu.id;
                return (
                  <div
                    key={stu.id}
                    draggable
                    onDragStart={(e) => {
                      setDraggedStudentId(stu.id);
                      e.dataTransfer.setData('text/plain', stu.id);
                      e.dataTransfer.effectAllowed = 'move';
                    }}
                    onDragEnd={() => setDraggedStudentId(null)}
                    onClick={() => {
                      if (isSelectedForPlacement) {
                        setActiveSelectedStudentId(null);
                      } else {
                        setActiveSelectedStudentId(stu.id);
                      }
                    }}
                    className={`rounded-xl p-2 flex items-center justify-between gap-2 cursor-grab active:cursor-grabbing border transition-all shadow-2xs ${
                      isSelectedForPlacement
                        ? 'bg-amber-100 dark:bg-amber-950/60 border-amber-400 text-amber-950 dark:text-amber-200 ring-2 ring-amber-400'
                        : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-indigo-400'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-6 h-6 rounded-lg bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300 flex items-center justify-center font-black text-xs shrink-0">
                        {stu.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-black text-slate-800 dark:text-slate-100 truncate">
                          {stu.name}
                        </p>
                        <span className="text-[9px] text-slate-400 truncate block">
                          {stu.phone || 'Chưa có SĐT'}
                        </span>
                      </div>
                    </div>
                    <span className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950 px-1.5 py-0.5 rounded">
                      {isSelectedForPlacement ? 'Đang chọn' : 'Kéo / Bấm'}
                    </span>
                  </div>
                );
              })
            )}
          </div>

          {/* Quick Status Legend */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[10px] space-y-1 text-slate-500">
            <span className="font-black uppercase text-[9px] text-slate-400 block tracking-wider">
              Trạng Thái Điểm Danh:
            </span>
            <div className="flex items-center gap-2.5 flex-wrap font-bold">
              <span className="text-emerald-600">✓ Có mặt</span>
              <span className="text-rose-600">✕ Vắng mặt</span>
              <span className="text-amber-600 font-bold">M Đi muộn</span>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: STUDENT DESK DETAIL DRAWER */}
      {/* ========================================================================= */}
      {selectedSeatDetail && (
        <div className="fixed inset-0 z-60 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 shadow-2xl max-w-lg w-full flex flex-col gap-4 max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 flex items-center justify-center font-black text-sm uppercase">
                  {activeStudentInDrawer ? activeStudentInDrawer.name.charAt(0).toUpperCase() : 'BÀN'}
                </div>
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-indigo-500">
                    Bàn {selectedSeatDetail.deskId} • Ghế {selectedSeatDetail.seatIndex + 1}
                  </span>
                  <h3 className="text-base font-black text-slate-800 dark:text-slate-100">
                    {activeStudentInDrawer ? activeStudentInDrawer.name : 'Xếp Học Sinh Vào Ghế Này'}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSeatDetail(null)}
                className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 hover:text-slate-600 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* If student is seated */}
            {activeStudentInDrawer ? (
              <div className="space-y-4">
                {/* 1. Attendance Buttons */}
                <div>
                  <label className="text-[11px] font-black uppercase text-slate-400 block mb-2">
                    1. Trạng Thái Điểm Danh Buổi Học
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => handleSetAttendanceStatus(activeStudentInDrawer.id, 'present')}
                      className={`py-2.5 px-3 rounded-xl font-black text-xs transition-all cursor-pointer border ${
                        sessionData[activeStudentInDrawer.id]?.attendanceStatus === 'present'
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                          : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-emerald-50'
                      }`}
                    >
                      ✓ Có Mặt
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetAttendanceStatus(activeStudentInDrawer.id, 'late')}
                      className={`py-2.5 px-3 rounded-xl font-black text-xs transition-all cursor-pointer border ${
                        sessionData[activeStudentInDrawer.id]?.attendanceStatus === 'late'
                          ? 'bg-amber-500 text-white border-amber-500 shadow-xs'
                          : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-amber-50'
                      }`}
                    >
                      Đi Muộn
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetAttendanceStatus(activeStudentInDrawer.id, 'absent')}
                      className={`py-2.5 px-3 rounded-xl font-black text-xs transition-all cursor-pointer border ${
                        sessionData[activeStudentInDrawer.id]?.attendanceStatus === 'absent'
                          ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                          : 'bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:bg-rose-50'
                      }`}
                    >
                      ✕ Vắng Mặt
                    </button>
                  </div>
                </div>

                {/* 2. Bonus Stars */}
                <div className="bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-2xl p-3.5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black uppercase text-amber-800 dark:text-amber-200">
                      Điểm Cộng Thi Đua
                    </span>
                    <span className="text-sm font-black text-amber-600 dark:text-amber-400">
                      +{sessionData[activeStudentInDrawer.id]?.stars || 0} Sao
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => handleAddStar(activeStudentInDrawer.id, 1, e)}
                      className="flex-1 bg-amber-500 hover:bg-amber-400 text-white font-black py-2 rounded-xl text-xs shadow-xs cursor-pointer active:scale-95"
                    >
                      +1 Sao Phát Biểu
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleAddStar(activeStudentInDrawer.id, 2, e)}
                      className="flex-1 bg-amber-600 hover:bg-amber-500 text-white font-black py-2 rounded-xl text-xs shadow-xs cursor-pointer active:scale-95"
                    >
                      +2 Bài Xuất Sắc
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddStar(activeStudentInDrawer.id, -1)}
                      disabled={!sessionData[activeStudentInDrawer.id]?.stars}
                      className="px-3 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-black py-2 rounded-xl text-xs cursor-pointer disabled:opacity-30"
                      title="Trừ 1 sao"
                    >
                      -1
                    </button>
                  </div>
                </div>

                {/* 3. Badges */}
                <div>
                  <label className="text-[11px] font-black uppercase text-slate-400 block mb-2">
                    3. Ghi Nhận Thái Độ & Biểu Hiện Tại Lớp
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {PRESET_ATTITUDE_BADGES.map((badge) => {
                      const isSelected = sessionData[activeStudentInDrawer.id]?.badges?.includes(badge.id);
                      return (
                        <button
                          key={badge.id}
                          type="button"
                          onClick={() => handleToggleBadge(activeStudentInDrawer.id, badge)}
                          className={`p-2 rounded-xl border text-left flex items-center gap-2 transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                              : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-indigo-50/50'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="text-[11px] font-black truncate">{badge.label}</p>
                            <span className="text-[9px] opacity-75 font-bold block">
                              {badge.points > 0 ? `+${badge.points} sao` : `${badge.points} sao`}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 4. Quick Notes Input */}
                <div className="space-y-1.5">
                  <label className="text-[11px] font-black uppercase text-slate-400 block">
                    4. Ghi Chú Riêng Về Học Sinh Này
                  </label>
                  <input
                    type="text"
                    value={sessionData[activeStudentInDrawer.id]?.quickNotes?.join(', ') || ''}
                    onChange={(e) => {
                      const text = e.target.value;
                      updateStudentAttitude(activeStudentInDrawer.id, (prev) => ({
                        ...prev,
                        quickNotes: text ? [text] : [],
                        lastUpdated: new Date().toISOString(),
                      }));
                    }}
                    placeholder="Ví dụ: Em ngồi bàn 2 mất tập trung, cần nhắc nhở..."
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {/* Bottom Actions */}
                <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenDraft) {
                        onOpenDraft(activeStudentInDrawer.id);
                      }
                      setSelectedSeatDetail(null);
                    }}
                    className="text-xs font-black text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                  >
                    Xem Phiếu Học Tập Em Này ➔
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      handleRemoveStudentFromSeat(
                        selectedSeatDetail.deskId,
                        selectedSeatDetail.seatIndex
                      );
                      setSelectedSeatDetail(null);
                    }}
                    className="text-xs font-bold text-rose-500 hover:text-rose-600 cursor-pointer"
                  >
                    ✕ Bỏ xếp chỗ
                  </button>
                </div>
              </div>
            ) : (
              /* If this seat is empty: Pick student to assign */
              <div className="space-y-3">
                <p className="text-xs text-slate-500 font-bold">
                  Bấm chọn học sinh lớp {selectedClass} để xếp vào vị trí này ngay:
                </p>
                <div className="max-h-60 overflow-y-auto space-y-1.5 custom-scrollbar pr-1">
                  {unassignedStudents.length === 0 ? (
                    <div className="text-center py-6 text-slate-400 text-xs font-bold">
                      Không còn học sinh nào chưa xếp chỗ!
                    </div>
                  ) : (
                    unassignedStudents.map((stu) => (
                      <button
                        key={stu.id}
                        type="button"
                        onClick={() => {
                          handleAssignStudentToSeat(
                            selectedSeatDetail.deskId,
                            selectedSeatDetail.seatIndex,
                            stu.id
                          );
                          setSelectedSeatDetail(null);
                        }}
                        className="w-full bg-slate-50 hover:bg-indigo-50 dark:bg-slate-950 dark:hover:bg-slate-800 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between text-left cursor-pointer transition-colors"
                      >
                        <span className="text-xs font-black text-slate-800 dark:text-slate-100">
                          {stu.name}
                        </span>
                        <span className="text-[10px] font-black text-indigo-600 dark:text-indigo-400 bg-indigo-100 dark:bg-indigo-900 px-2 py-0.5 rounded">
                          Xếp Vào Đây ↵
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: ADD / EDIT CUSTOM DESK MODAL */}
      {/* ========================================================================= */}
      {/* MODAL 2: ADD / EDIT DESK POPUP */}
      {/* ========================================================================= */}
      {isAddDeskModalOpen && (
        <div className="fixed inset-0 z-70 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 max-w-md w-full flex flex-col gap-4 text-slate-800 dark:text-slate-100">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-black text-xs uppercase">
                  BÀN
                </div>
                <div>
                  <h3 className="font-extrabold text-sm sm:text-base">
                    {editingDesk ? `Chỉnh Sửa Bàn: ${editingDesk.label}` : 'Thêm Bàn Học Mới'}
                  </h3>
                  <p className="text-[11px] text-slate-400 font-bold">
                    Tùy chỉnh theo sơ đồ thực tế phòng học của giáo viên
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddDeskModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 hover:text-slate-600 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveDesk} className="flex flex-col gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-black uppercase text-slate-600 dark:text-slate-400">
                  Tên Bàn Học:
                </label>
                <input
                  type="text"
                  required
                  value={newDeskForm.label}
                  onChange={(e) => setNewDeskForm({ ...newDeskForm, label: e.target.value })}
                  placeholder="Ví dụ: Bàn 1, Bàn Giáo Viên, Bàn Nhóm A..."
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-black uppercase text-slate-600 dark:text-slate-400">
                  Thuộc Dãy / Khu Vực:
                </label>
                <select
                  value={newDeskForm.groupName}
                  onChange={(e) => setNewDeskForm({ ...newDeskForm, groupName: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {existingGroupNames.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                  <option value="__custom__">+ Tạo Dãy Mới...</option>
                </select>
                {newDeskForm.groupName === '__custom__' && (
                  <input
                    type="text"
                    required
                    value={newDeskForm.customGroup}
                    onChange={(e) => setNewDeskForm({ ...newDeskForm, customGroup: e.target.value })}
                    placeholder="Nhập tên dãy mới (VD: Dãy 4 - Cuối Lớp, Dãy Bàn Thí Nghiệm...)"
                    className="w-full mt-2 bg-slate-50 dark:bg-slate-950 border border-indigo-300 dark:border-indigo-700 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-black uppercase text-slate-600 dark:text-slate-400">
                  Số Chỗ Ngồi (Ghế trên mỗi bàn):
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[1, 2, 3, 4].map((cap) => (
                    <button
                      key={cap}
                      type="button"
                      onClick={() => setNewDeskForm({ ...newDeskForm, seatCapacity: cap })}
                      className={`py-2 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                        newDeskForm.seatCapacity === cap
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-indigo-50/50'
                      }`}
                    >
                      {cap} {cap === 1 ? 'Ghế (Đơn)' : cap === 2 ? 'Ghế (Đôi)' : 'Ghế'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 mt-2">
                <button
                  type="button"
                  onClick={() => setIsAddDeskModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Hủy Bỏ
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-black bg-indigo-600 hover:bg-indigo-500 text-white shadow-md active:scale-95 cursor-pointer transition-all"
                >
                  {editingDesk ? 'Lưu Thay Đổi' : 'Thêm Bàn Ngay'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL: ADD / RENAME GROUP */}
      {/* ========================================================================= */}
      {isGroupModalOpen && (
        <div className="fixed inset-0 z-70 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 max-w-md w-full flex flex-col gap-4 text-slate-800 dark:text-slate-100">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-black text-xs uppercase">
                  DÃY
                </div>
                <div>
                  <h3 className="font-extrabold text-sm sm:text-base">
                    {groupModalMode === 'add' ? 'Thêm Dãy Bàn Mới' : 'Đổi Tên Dãy Bàn'}
                  </h3>
                  <p className="text-[11px] text-slate-400 font-bold">
                    {groupModalMode === 'add'
                      ? 'Tạo thêm 1 cột dãy bàn mới trong phòng học'
                      : `Cập nhật tên hiển thị cho ${groupOldName}`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsGroupModalOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 hover:text-slate-600 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleGroupModalSubmit} className="flex flex-col gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-black uppercase text-slate-600 dark:text-slate-400">
                  Tên Dãy / Tổ Nhóm:
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={groupInputName}
                  onChange={(e) => setGroupInputName(e.target.value)}
                  placeholder="Ví dụ: Dãy 1 (Bên Cửa Sổ), Dãy 2 (Ở Giữa), Tổ 1..."
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 mt-2">
                <button
                  type="button"
                  onClick={() => setIsGroupModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Hủy Bỏ
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-black bg-indigo-600 hover:bg-indigo-500 text-white shadow-md active:scale-95 cursor-pointer transition-all"
                >
                  {groupModalMode === 'add' ? 'Thêm Dãy Ngay' : 'Lưu Tên Mới'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: RANDOM STUDENT WINNER POPUP */}
      {/* ========================================================================= */}
      {pickedStudent && (
        <div className="fixed inset-0 z-70 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in zoom-in-95 duration-200">
          <div className="bg-gradient-to-br from-indigo-900 via-purple-900 to-slate-900 border-2 border-amber-400 rounded-3xl p-6 text-center text-white flex flex-col items-center gap-4 relative overflow-hidden max-w-md w-full">
            <div className="px-4 py-1.5 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center text-xs font-black shadow-lg shadow-amber-400/50 uppercase">
              XUẤT SẮC
            </div>

            <div>
              <span className="text-xs uppercase font-black tracking-widest text-amber-300 block">
                HỌC SINH ĐƯỢC CHỌN LÊN BẢNG / TRẢ LỜI
              </span>
              <h2 className="text-2xl font-black mt-1 text-white">
                {pickedStudent.name}
              </h2>
              <span className="text-xs text-purple-200 font-bold mt-0.5 block">
                Lớp {pickedStudent.className}
              </span>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={(e) => {
                  handleAddStar(pickedStudent.id, 1, e);
                  setPickedStudent(null);
                }}
                className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-black px-4 py-2.5 rounded-xl text-xs shadow-md cursor-pointer active:scale-95"
              >
                Thưởng +1 Sao
              </button>
              <button
                type="button"
                onClick={() => setPickedStudent(null)}
                className="bg-white/20 hover:bg-white/30 text-white font-bold px-4 py-2.5 rounded-xl text-xs cursor-pointer active:scale-95"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Helper: Group desks by Group Name (e.g. Dãy Trái, Dãy Giữa, Dãy Phải)
// ---------------------------------------------------------------------------
function groupDesks(desks: DeskPosition[]) {
  const groups: { name: string; desks: DeskPosition[] }[] = [];
  const map = new Map<string, DeskPosition[]>();

  desks.forEach((desk) => {
    const gName = desk.groupName || 'Khu Vực Bàn Học';
    if (!map.has(gName)) {
      map.set(gName, []);
    }
    map.get(gName)!.push(desk);
  });

  map.forEach((dList, name) => {
    groups.push({ name, desks: dList });
  });

  return groups;
}

// ---------------------------------------------------------------------------
// Helper: Load or Initialize Layout for Class
// ---------------------------------------------------------------------------
function loadLayoutForClass(className: string, classStudents: Student[]): ClassSeatingLayout {
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY_PREFIX}${className}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.desks) && parsed.desks.length > 0) {
        return parsed;
      }
    }
  } catch (e) {
    console.warn('Failed to parse saved layout:', e);
  }

  // Default initial layout: 3 rows of 4 desks (12 desks, 24 seats)
  const desks: DeskPosition[] = [];
  const rowNames = ['Dãy 1 (Bên Trái)', 'Dãy 2 (Ở Giữa)', 'Dãy 3 (Bên Phải)'];
  let deskIndex = 1;

  for (let col = 0; col < 3; col++) {
    for (let r = 0; r < 4; r++) {
      desks.push({
        id: `desk-${deskIndex}`,
        label: `Bàn ${deskIndex}`,
        row: r,
        col: col,
        groupName: rowNames[col],
        seatCapacity: 2,
        seatStudentIds: [null, null],
      });
      deskIndex++;
    }
  }

  // Pre-fill with existing class students
  const studentQueue = [...classStudents];
  desks.forEach((desk) => {
    for (let i = 0; i < desk.seatCapacity; i++) {
      if (studentQueue.length > 0) {
        desk.seatStudentIds[i] = studentQueue.shift()!.id;
      }
    }
  });

  return {
    className,
    layoutTemplate: 'custom',
    gridRows: 4,
    gridCols: 3,
    desks,
    updatedAt: new Date().toISOString(),
  };
}
