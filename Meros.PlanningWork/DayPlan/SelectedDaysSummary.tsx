import * as React from 'react';
import { DateTime } from 'luxon';
import { PlanningBar, createPlanningDataFromArray } from './PlanningBar';
import { Options } from './UserPlanningPage';
import { getToString,
liteKey, Lite, EntityControlMessage, OperationMessage } from '@framework/Signum.Entities';
import { DayPlanEntity } from './Meros.PlanningWork.DayPlan';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { DayPlanClient } from './DayPlanClient';
import { Button } from 'react-bootstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { LinkButton } from '@framework/Basics/LinkButton';
import { IDomainEntity } from '../../Meros.Project/Meros.Project';
import { AbsenceTimeEntity, AbsenceTimeMessage } from '../Absence/Meros.PlanningWork.Absence';
import { Navigator } from '@framework/Navigator';

interface SelectedDaysSummaryProps {
  selectedDates: Set<string>;
  dayPlansByDate: { [date: string]: DayPlanEntity } | null;
  user: Lite<UserEntity> | null;
  onDayPlansUpdated: (dayPlans: DayPlanEntity[]) => void;
}

export function SelectedDaysSummary({ selectedDates, dayPlansByDate, user, onDayPlansUpdated }: SelectedDaysSummaryProps): React.JSX.Element {

const selectedDayPlans = React.useMemo(() => {
  if (!dayPlansByDate || selectedDates.size === 0) return null;
    
  return Array.from(selectedDates)
    .filter(date => dayPlansByDate[date])
    .map(date => dayPlansByDate[date]);
}, [dayPlansByDate, selectedDates]);

  const selectedPlanningData = React.useMemo(() => {
    if (!selectedDayPlans || selectedDayPlans.length === 0) return null;
    return createPlanningDataFromArray(selectedDayPlans);
  }, [selectedDayPlans]);

  const selectedDateSubtitle = React.useMemo(() => {
    if (selectedDates.size === 0) return "0 Selected Dates";
    if (selectedDates.size === 1) {
      const date = Array.from(selectedDates)[0];
      return DateTime.fromISO(date).toLocaleString(DateTime.DATE_SHORT);
    }
    return `${selectedDates.size} Selected Dates`;
  }, [selectedDates]);

  const handleOpenForWork = () => {
    if (!selectedDayPlans || !user) return;

    const updatedPlans = selectedDayPlans.map(dp => ({
      ...dp,
      openForWorkTime: dp.remainingTime
    }));

    DayPlanClient.API.savePlansUser({
      user: user,
      plans: updatedPlans
    }).then(responsePlans => {
      onDayPlansUpdated(responsePlans);
    });
  };

  const handleDeleteOpenForWork = () => {
    if (!selectedDayPlans || !user) return;

    const updatedPlans = selectedDayPlans.map(dp => ({
      ...dp,
      openForWorkTime: 0,
      modified: true
    }));

    DayPlanClient.API.savePlansUser({
      user: user,
      plans: updatedPlans
    }).then(responsePlans => {
      onDayPlansUpdated(responsePlans);
    });
  };

  const handleDeleteDomain = (domain: Lite<IDomainEntity>) => {
    if (!selectedDayPlans || !user) return;

    const domainKey = liteKey(domain);
    const updatedPlans = selectedDayPlans.map(dp => ({
      ...dp,
      domainPlans: dp.domainPlans.filter(plan => liteKey(plan.element.domain) !== domainKey),
      modified: true
    }));

    DayPlanClient.API.savePlansUser({
      user: user,
      plans: updatedPlans
    }).then(responsePlans => {
      onDayPlansUpdated(responsePlans);
    });
  };

  const minMax = React.useMemo(() => {
    if (selectedDates.size === 0) return null;
    const dates = Array.from(selectedDates).map(d => DateTime.fromISO(d));
    return {
      min: dates.min(),
      max: dates.max()
    };
  }, [selectedDates]);

  const handleCreateAbsence = () => {
    if (!user) return;

    var dates = Array.from(selectedDates).map(d => DateTime.fromISO(d));

    Navigator.view(AbsenceTimeEntity.New({
      user: user,
      startDate: minMax?.min?.toISODate()!,
      endDate: minMax?.max?.toISODate()!,
    }));
  };

  return (
    <>
      <div className="mb-3">
        <h4>User Planning</h4>
        <h6 className="text-muted">{selectedDateSubtitle}</h6>
      </div>

      {selectedPlanningData && (
        <div className="mb-3">
          <PlanningBar data={selectedPlanningData} />
          <div className="mt-3">
            {selectedPlanningData.domainEntries.map(entry => {
              const color = Options.getDomainColor(entry.domain);
              return (
                <SelectedDaysItem
                  key={liteKey(entry.domain)}
                  color={color}
                  title={getToString(entry.domain)}
                  hours={entry.totalTime}
                  onDelete={() => handleDeleteDomain(entry.domain)}
                  totalAvailableTime={selectedPlanningData.totalAvailableTime}
                />
              );
            })}
            {selectedPlanningData.totalOpenForWork > 0 && (
              <SelectedDaysItem
                color={Options.openForWorkColor}
                title="Open for Work"
                hours={selectedPlanningData.totalOpenForWork}
                totalAvailableTime={selectedPlanningData.totalAvailableTime}
                onDelete={handleDeleteOpenForWork}
              />
            )}
            {selectedPlanningData.totalRemaining > 0 && (
              <SelectedDaysItem
                color={Options.remainingColor}
                title="Remaining"
                hours={selectedPlanningData.totalRemaining}
                totalAvailableTime={selectedPlanningData.totalAvailableTime}
                showBorder={true}
              />
            )}
            {selectedPlanningData.totalAbsence > 0 && (
              <SelectedDaysItem
                color={Options.absenceColor}
                title="Absence"
                hours={selectedPlanningData.totalAbsence}
                totalAvailableTime={selectedPlanningData.totalAvailableTime}
              />
            )}
          </div>

          <div className="row mt-4">
            <div className="col-sm-6">
              <Button
                variant="primary"
                onClick={handleOpenForWork}
                disabled={!selectedDayPlans || selectedDayPlans.length === 0 || !user || selectedPlanningData?.totalRemaining === 0}
                className="w-100">
                 {DayPlanEntity.nicePropertyName(a => a.openForWorkTime)}
              </Button>
            </div>
            <div className="col-sm-6">
              <Button
                variant="secondary"
                onClick={handleCreateAbsence}
                disabled={!user || !minMax || !minMax.min || !minMax.max || minMax.max.diff(minMax.min, "days").days != selectedDates.size}
                className="w-100">
                <FontAwesomeIcon icon="plus" /> {OperationMessage.Create0.niceToString(AbsenceTimeEntity.niceName())}
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

interface SelectedDaysItemProps {
  color: string;
  title: string;
  hours: number;
  totalAvailableTime: number;
  showBorder?: boolean;
  onDelete?: () => void;
}

export function SelectedDaysItem({ color, title, hours, totalAvailableTime, showBorder, onDelete }: SelectedDaysItemProps): React.JSX.Element {
  const percentage = (hours / totalAvailableTime) * 100;

  return (
    <div className="d-flex align-items-center mb-2">
      <div 
        style={{
          width: '16px',
          height: '16px',
          borderRadius: '50%',
          backgroundColor: color,
          border: showBorder ? '1px solid var(--bs-border-color)' : undefined,
          marginRight: '8px',
          flexShrink: 0
        }}
      />
      <div className="flex-grow-1">
        <div>{title}</div>
        <div className="text-muted small">
          {hours.toFixed(2)}h ({percentage.toFixed(1)}%)
        </div>
      </div>
      {onDelete && (
        <LinkButton title={EntityControlMessage.Remove.niceToString()} className="sf-line-button sf-remove" onClick={onDelete}>
          <FontAwesomeIcon icon="trash-alt" />
        </LinkButton>
        )}
    </div>
  );
}
