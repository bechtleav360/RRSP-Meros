import * as React from 'react';
import { DateTime } from 'luxon';
import { IDomainEntity } from '../../Meros.Project/Meros.Project';
import { DayPlanEntity,PlanningColorBy,UserPlanMessage } from './Meros.PlanningWork.DayPlan';
import { Options } from './UserPlanningPage';
import { getToString, Lite, liteKey } from '@framework/Signum.Entities';
import { OrderPositionType } from '../../Meros.Project/Orders/Meros.Project.Orders';
import { getOrderPositionTypeToColor } from '../../Meros.WorkLogs/WorkLogsClient';

export interface PlanningData {
  totalAvailableTime: number;
  totalWeekendOrHolidays: number;
  totalOpenForWork: number;
  totalRemaining: number;
  totalAbsence: number;
  domainEntries: PlanningDomainEntry[];
}

export interface PlanningDomainEntry {
    domain: Lite<IDomainEntity>;
    typicalOrderType?: OrderPositionType;
    totalTime: number;
}

export function getEffectiveAvailableTime(d: DayPlanEntity): number {
  return isWeekendOrHoliday(d) ? 0 : (d.availableTime ?? 0) - getTotalAbsence(d);
}

export function recalculateRemainingTime(d: DayPlanEntity): void {
  d.remainingTime = getEffectiveAvailableTime(d) -
    (d.openForWorkTime ?? 0) -
    d.domainPlans.sum(a => a.element.time ?? 0);

  d.modified = true;
}


export function getTotalAbsence(dp: DayPlanEntity): number {
  return (dp.outlookAbsenceTime ?? 0) + (dp.otherAbsenceTime ?? 0);
}

export function isWeekendOrHoliday(dp: DayPlanEntity): boolean {

  if (dp.isHolidayFromCalendar)
    return true;

  const date = DateTime.fromISO(dp.date);
  const dayOfWeek = date.weekday;
  return dayOfWeek === 6 || dayOfWeek === 7;
}

export function createPlanningDataFromArray(dayPlans: DayPlanEntity[], typicalOrderTypes: Record<string, OrderPositionType> | undefined): PlanningData {

  const totalAvailableTime = dayPlans.sum(dp => dp.availableTime ?? 0);
  const totalWeekendOrHolidays = dayPlans.filter(a => isWeekendOrHoliday(a)).sum(a => a.availableTime ?? 0);
  const totalOpenForWork = dayPlans.sum(dp => dp.openForWorkTime ?? 0);
  const totalRemaining = dayPlans.sum(dp => dp.remainingTime ?? 0);
  const totalAbsence = dayPlans.sum(dp => getTotalAbsence(dp));

  const domainEntries = dayPlans.flatMap(a => a.domainPlans).map(mle => mle.element)
    .groupBy(entity => entity.domain, d => liteKey(d))
    .orderBy(gr => liteKey(gr.key))
    .map<PlanningDomainEntry>(gr => ({
      domain: gr.key,
      typicalOrderType: typicalOrderTypes?.[liteKey(gr.key)],
      totalTime: gr.elements.sum(e => e.time)
    }));

  return {
    totalAvailableTime,
    totalWeekendOrHolidays, 
    totalOpenForWork,
    totalRemaining,
    totalAbsence,
    domainEntries
  };
}

export function createPlanningDataFromSingle(dayPlan: DayPlanEntity, typicalOrderTypes: Record<string, OrderPositionType> | undefined): PlanningData {
  const totalAvailableTime = dayPlan.availableTime;
  const totalWeekendOrHolidays = isWeekendOrHoliday(dayPlan) ? (dayPlan.availableTime ?? 0) : 0;
  const totalOpenForWork = dayPlan.openForWorkTime ?? 0;
  const totalRemaining = dayPlan.remainingTime ?? 0;
  const totalAbsence = getTotalAbsence(dayPlan);

  const domainEntries = dayPlan.domainPlans.map(mle => mle.element)
    .orderBy(entry => liteKey(entry.domain))
    .map<PlanningDomainEntry>(entry => ({
      domain: entry.domain,
      typicalOrderType: typicalOrderTypes?.[liteKey(entry.domain)],
      totalTime: entry.time
    }));

  return {
    totalAvailableTime,
    totalWeekendOrHolidays,
    totalOpenForWork,
    totalRemaining,
    totalAbsence,
    domainEntries
  };
}



export function PlanningBar({ data, colorBy }: { 
  data: PlanningData; 
  colorBy: PlanningColorBy;
}): React.JSX.Element {
  const { totalAvailableTime, totalOpenForWork, totalRemaining, totalAbsence, totalWeekendOrHolidays, domainEntries } = data;
  
  if (totalAvailableTime === 0) {
    return <div className="progress" style={{ height: '20px' }}></div>;
  }

  return (
    <div className="progress" style={{ height: '20px' }}>
      {/* Domain plans */}
      {domainEntries.map(entry => {
        const percentage = (entry.totalTime / totalAvailableTime) * 100;
        const color = colorBy == "Project" ? Options.getDomainColor(entry.domain) : 
          getOrderPositionTypeToColor(entry.typicalOrderType);

        return (
          <div
            key={entry.domain.EntityType + ";" + entry.domain.id}
            className="progress-bar"
            role="progressbar"
            style={{ 
              width: `${percentage}%`,
              background: color
            }}
            title={`${getToString(entry.domain)} (${entry.typicalOrderType == null ? "?" : OrderPositionType.niceToString(entry.typicalOrderType)}): ${entry.totalTime.toFixed(2)}h`}
          />
        );
      })}
      
      {/* Open for work */}
      {totalOpenForWork > 0 && (
        <div
          className="progress-bar"
          role="progressbar"
          style={{ 
            width: `${(totalOpenForWork / totalAvailableTime) * 100}%`,
            background: Options.openForWorkColor
          }}
          title={UserPlanMessage.OpenForWork.niceToString() + `: ${totalOpenForWork.toFixed(2)}h`}
        />
      )}
      
      {/* Remaining time */}
      {totalRemaining > 0 && (
        <div
          className="progress-bar"
          role="progressbar"
          style={{ 
            width: `${(totalRemaining / totalAvailableTime) * 100}%`,
            background: Options.remainingColor
          }}
          title={UserPlanMessage.RemainingTime.niceToString() + `: ${totalRemaining.toFixed(2)}h`}
        />
      )}
      
      {/* Absence time */}
      {totalAbsence > 0 && (
        <div
          className="progress-bar"
          role="progressbar"
          style={{ 
            width: `${(totalAbsence / totalAvailableTime) * 100}%`,
            backgroundColor: Options.absenceColor
          }}
          title={UserPlanMessage.Absence.niceToString() + `: ${totalAbsence.toFixed(2)}h`}
        />
      )}

      {/* Absence time */}
      {totalWeekendOrHolidays > 0 && (
        <div
          className="progress-bar"
          role="progressbar"
          style={{ 
            width: `${(totalWeekendOrHolidays / totalAvailableTime) * 100}%`,
            backgroundColor: Options.weekendOrHolidayColor
          }}
          title={UserPlanMessage.WeekendsAndHolidays.niceToString() + `: ${totalWeekendOrHolidays.toFixed(2)}h`}
        />
      )}
    </div>
  );
} 
