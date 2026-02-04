import { DateTime } from 'luxon'
import * as React from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { classes } from '@framework/Globals'
import "./DayPlan.css"
import { DayPlanEntity, PlanningColorBy, WorkLoadMessage, UserPlanMessage } from './Meros.PlanningWork.DayPlan';
import { getTotalAbsence,
PlanningBar, createPlanningDataFromSingle } from './PlanningBar';
import { toNumberFormat } from '@framework/Reflection'
import { OrderPositionType } from '../../Meros.Project/Orders/Meros.Project.Orders';

interface UserPlanningCalendarProps {
  startDate: string;
  endDate: string;
  dayPlansByDate: { [date: string]: DayPlanEntity } | null;
  selectedDates: Set<string>;
  setSelectedDates: (dates: Set<string>) => void;
  colorBy: PlanningColorBy;
  typicalOrderTypes: Record<string, OrderPositionType> | undefined;
}

type DragState = {
  dragMode: 'add' | 'remove';
  dragStartDate: string;
  preserveExisting: boolean; // true when Ctrl is held during drag
} | null;

export function UserPlanningCalendar({ 
  startDate, 
  endDate, 
  dayPlansByDate,
  selectedDates,
  setSelectedDates,
  typicalOrderTypes,
  colorBy,
}: UserPlanningCalendarProps): React.JSX.Element {
  const start = DateTime.fromISO(startDate);
  const weeks = getWeeks(start, DateTime.fromISO(endDate));
  const monthGroups = getMonthGroups(weeks);

  // Internal state
  const [dragState, setDragState] = React.useState<DragState>(null);

  // Helper to check if date is valid (not null)
  const isValidDate = (date: string | null): date is string => date !== null;

  // Get date position in the grid (week index, day index)
  const getDatePosition = (date: string): { weekIdx: number; dayIdx: number } | null => {
    for (let weekIdx = 0; weekIdx < weeks.length; weekIdx++) {
      for (let dayIdx = 0; dayIdx < weeks[weekIdx].length; dayIdx++) {
        if (weeks[weekIdx][dayIdx] === date) {
          return { weekIdx, dayIdx };
        }
      }
    }
    return null;
  };

  // Get all dates in a rectangle (grid-based, not time-based)
  const getRectangleDates = (date1: string, date2: string): string[] => {
    const pos1 = getDatePosition(date1);
    const pos2 = getDatePosition(date2);
    
    if (!pos1 || !pos2) return [];
    
    const minWeekIdx = Math.min(pos1.weekIdx, pos2.weekIdx);
    const maxWeekIdx = Math.max(pos1.weekIdx, pos2.weekIdx);
    const minDayIdx = Math.min(pos1.dayIdx, pos2.dayIdx);
    const maxDayIdx = Math.max(pos1.dayIdx, pos2.dayIdx);
    
    const result: string[] = [];
    for (let weekIdx = minWeekIdx; weekIdx <= maxWeekIdx; weekIdx++) {
      for (let dayIdx = minDayIdx; dayIdx <= maxDayIdx; dayIdx++) {
        const date = weeks[weekIdx]?.[dayIdx];
        if (isValidDate(date)) {
          result.push(date);
        }
      }
    }
    
    return result;
  };

  // Handle mouse down on a date cell
  const handleMouseDown = (date: string | null, e: React.MouseEvent) => {
    if (!isValidDate(date)) return;
    
    e.preventDefault();
    
    //var plan = date && dayPlansByDate ? dayPlansByDate[date] : null;
    //console.log(plan && createPlanningDataFromSingle(plan));

    const isCtrlPressed = e.ctrlKey || e.metaKey;

    if (isCtrlPressed) {
      // Ctrl+click/drag: toggle cell and preserve existing selection if dragging
      const mode = selectedDates.has(date) ? 'remove' : 'add';
      setDragState({ dragMode: mode, dragStartDate: date, preserveExisting: true });
      
      // Toggle this cell
      const newSelected = new Set(selectedDates);
      if (mode === 'add') {
        newSelected.add(date);
      } else {
        newSelected.delete(date);
      }
      setSelectedDates(newSelected);
    } else {
      // Normal drag: clear selection and start new rectangle
      const mode = selectedDates.has(date) ? 'remove' : 'add';
      setDragState({ dragMode: mode, dragStartDate: date, preserveExisting: false });
      
      // Clear previous selection and select/deselect this date
      const newSelected = new Set<string>();
      if (mode === 'add') {
        newSelected.add(date);
      }
      setSelectedDates(newSelected);
    }
  };

  // Handle mouse enter on a date cell during drag
  const handleMouseEnter = (date: string | null) => {
    if (!isValidDate(date) || !dragState) return;
    
    const rectangleDates = getRectangleDates(dragState.dragStartDate, date);
    
    // Start with existing selection if Ctrl was held, otherwise start fresh
    const newSelected = dragState.preserveExisting ? new Set(selectedDates) : new Set<string>();
    
    if (dragState.dragMode === 'add') {
      rectangleDates.forEach(d => newSelected.add(d));
    } else {
      // Remove mode: remove the rectangle from selection
      rectangleDates.forEach(d => newSelected.delete(d));
    }
    
    setSelectedDates(newSelected);
  };

  // Handle mouse up - end drag
  const handleMouseUp = () => {
    if (dragState) {
      setDragState(null);
    }
  };

  // Add global mouse up listener
  React.useEffect(() => {
    document.addEventListener('mouseup', handleMouseUp);
    return () => {
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [dragState]);

  const numberFormatter = toNumberFormat("0.0");

  const now = DateTime.now();
  const currentWeek = now.weekNumber;
  const currentYear = now.year;

  function getWeekWarning(week: (string | null)[]): null | "error" | "warning" {
    const firstValidDate = week.find(d => d !== null);
    
    if (!firstValidDate) 
      return null;

    const weekDateTime = DateTime.fromISO(firstValidDate);
    const weekYear = weekDateTime.year;

    const weekDiff = weekYear === currentYear 
      ? weekDateTime.weekNumber - currentWeek 
      : (52 - currentWeek) + weekDateTime.weekNumber;

    if (weekDiff < 0 || weekDiff > 8) 
    return null;

    const dates = week.map(date => date == null ? null : dayPlansByDate?.[date]).notNull();

    if (dates.every(a => a.remainingTime <= 0))
      return null;

    if (dates.some(a => a.openForWorkTime > 0 || getTotalAbsence(a) > 0 || a.domainPlans.length > 0))
      return "warning";

    return "error";
  }

  return (
    <div className="calendar-container" style={{ userSelect: 'none' }}>
      <table className="table table-bordered mb-1" style={{ tableLayout: 'fixed', width: '100%' }}>
        <thead>
          <tr>
            <th className="bg-body-secondary" style={{ width: '40px' }}></th>
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => (
              <th key={day} className="text-center bg-body-secondary">{day}</th>
            ))}
            <th className="text-center bg-body-secondary" style={{ width: '50px' }}>{UserPlanMessage.WN.niceToString()}</th>
          </tr>
        </thead>
        <tbody>
          {weeks.map((week, weekIdx) => {
            const monthGroup = monthGroups.find(mg => weekIdx >= mg.startWeekIdx && weekIdx <= mg.endWeekIdx);
            const showMonthCell = monthGroup && weekIdx === monthGroup.startWeekIdx;
            const firstDateInWeek = week.find(d => d !== null);
            const weekNumber = firstDateInWeek ? DateTime.fromISO(firstDateInWeek).weekNumber : null;
            
            return (
              <tr key={weekIdx}>
                {showMonthCell && (
                  <td 
                    rowSpan={monthGroup.rowSpan}
                    className="text-center align-middle fw-bold bg-body-secondary"
                    style={{ 
                      writingMode: 'sideways-lr',
                      textOrientation: 'mixed',
                    }}
                  >
                    {monthGroup.monthName}
                  </td>
                )}
                {week.map((date, dayIdx) => {
                  const dayPlan = date && dayPlansByDate ? dayPlansByDate[date] : null;
                  const isWeekend = date ? DateTime.fromISO(date).weekday >= 6 : false;
                  const isToday = date === DateTime.now().toISODate();
                  const isCurrentMonth = date ? DateTime.fromISO(date).month === start.month : false;
                  const isSelected = date ? selectedDates.has(date) : false;

                  // Check if this is the last day of the month in this cell
                  const nextWeek = weeks[weekIdx + 1];
                  const nextWeekSameDay = nextWeek ? nextWeek[dayIdx] : null;
                  const isMonthBottomBorder = date && nextWeekSameDay && 
                    DateTime.fromISO(date).month !== DateTime.fromISO(nextWeekSameDay).month;

                  // Check if the next day (to the right) is in a different month
                  const nextDay = week[dayIdx + 1];
                  const isMonthRightBorder = date && nextDay && 
                    DateTime.fromISO(date).month !== DateTime.fromISO(nextDay).month;

                  return (
                    <td 
                      key={dayIdx}
                      className={classes(
                        "p-2",
                        isWeekend && "bg-tertiary",
                        isToday && "text-info",
                        !isCurrentMonth && "text-muted",
                        isMonthBottomBorder && "a-border-bottom-3",
                        isMonthRightBorder && "a-border-end-3"
                      )}
                      style={{ 
                        minHeight: '100px', 
                        verticalAlign: 'top',
                        cursor: date ? 'pointer' : 'default',
                        backgroundColor: isSelected ? 'rgba(var(--bs-primary-rgb), 0.1)' : undefined,
                        boxShadow: isSelected ? 'inset 0 0 0 1px var(--bs-primary)' : undefined
                      }}
                      onMouseDown={e => handleMouseDown(date, e)}
                      onMouseEnter={() => handleMouseEnter(date)}
                    >
                      {date && (
                        <div className="">
                          <div className="fw-bold">{DateTime.fromISO(date).day} {dayPlan && !dayPlan.isNew && "*"} {dayPlan && dayPlan.remainingTime < 0 && <span title={UserPlanMessage.Overtime.niceToString()} className="text-danger float-end">+{numberFormatter.format(-dayPlan!.remainingTime)}h</span>} </div>
                          {dayPlan && <PlanningBar data={createPlanningDataFromSingle(dayPlan, typicalOrderTypes)} colorBy={colorBy}/>}
                        </div>
                      )}
                    </td>
                  );
                })}
                <td className="text-center align-middle fw-bold bg-body-secondary">
                  {(() => {
                    const warning = getWeekWarning(week);

                    return (<span 
                        title={warning === "warning"
                        ? UserPlanMessage.WeekIsPartiallyPlanned.niceToString()
                        : UserPlanMessage.WeekIsNotPlanned.niceToString()}
                      className={warning == "warning" ? "text-warning" : warning == "error" ? "text-danger" : undefined}>
                      {weekNumber}
  </span>);
                  })()}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
               <div className="text-muted d-flex align-items-center ms-5">
        <FontAwesomeIcon icon="info-circle" className="me-2"  />
        <small>{WorkLoadMessage.YouCanSelectDateRangesByDraggingWithTheMouseHold0ToAddMultipleSelections.niceToString().formatHtml(<kbd>Ctrl</kbd>)}</small>
      </div>
    </div>
  );
}

function getMonthGroups(weeks: (string | null)[][]): { monthName: string; startWeekIdx: number; endWeekIdx: number; rowSpan: number }[] {
  const groups: { monthName: string; startWeekIdx: number; endWeekIdx: number; rowSpan: number }[] = [];
  
  for (let i = 0; i < weeks.length; i++) {
    const week = weeks[i];
    
    // Count days per month in this week
    const monthCounts = new Map<number, number>();
    week.forEach(date => {
      if (date) {
        const month = DateTime.fromISO(date).month;
        monthCounts.set(month, (monthCounts.get(month) || 0) + 1);
      }
    });
    
    // Find the month with most days
    let maxCount = 0;
    let dominantMonth = 1;
    monthCounts.forEach((count, month) => {
      if (count > maxCount) {
        maxCount = count;
        dominantMonth = month;
      }
    });
    
    // Get month name from first date in week with that month
    const dateInMonth = week.find(d => d && DateTime.fromISO(d).month === dominantMonth);
    const monthName = dateInMonth ? DateTime.fromISO(dateInMonth).toFormat('MMMM') : '';
    
    // Check if we can extend the previous group
    if (groups.length > 0 && groups[groups.length - 1].monthName === monthName) {
      groups[groups.length - 1].endWeekIdx = i;
      groups[groups.length - 1].rowSpan++;
    } else {
      groups.push({
        monthName: monthName,
        startWeekIdx: i,
        endWeekIdx: i,
        rowSpan: 1
      });
    }
  }
  
  return groups;
}

function getWeeks(start: DateTime, end: DateTime): (string | null)[][] {
  const weeks: (string | null)[][] = [];
  let currentWeek: (string | null)[] = [];
  
  // Start from the first day of the week containing start date
  const firstDayOfWeek = start.startOf('week');
  let current = firstDayOfWeek;
  
  // Fill initial days before start date
  while (current < start) {
    currentWeek.push(null);
    current = current.plus({ day: 1 });
  }
  
  // Fill all days from start to end
  current = start;
  while (current <= end) {
    if (currentWeek.length === 7) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
    currentWeek.push(current.toISODate()!);
    current = current.plus({ day: 1 });
  }
  
  // Fill remaining days of the last week
  while (currentWeek.length < 7) {
    currentWeek.push(null);
  }
  
  if (currentWeek.length > 0) {
    weeks.push(currentWeek);
  }
  
  return weeks;
}
