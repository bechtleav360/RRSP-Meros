import * as React from 'react';
import { DateTime } from 'luxon';
import { PlanningBar, createPlanningDataFromArray } from './PlanningBar';
import { Options } from './UserPlanningPage';
import { getToString,
liteKey, Lite, EntityControlMessage, OperationMessage, is } from '@framework/Signum.Entities';
import { DayPlanEntity } from './Meros.PlanningWork.DayPlan';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { DayPlanClient } from './DayPlanClient';
import { Button } from 'react-bootstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { LinkButton } from '@framework/Basics/LinkButton';
import { IDomainEntity } from '../../Meros.Project/Meros.Project';
import { AbsenceTimeEntity, AbsenceTimeMessage } from '../Absence/Meros.PlanningWork.Absence';
import { Navigator } from '@framework/Navigator';
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient';
import { Finder } from '@framework/Finder';

interface SelectedDaysSummaryProps {
  selectedDates: Set<string>;
  dayPlansByDate: { [date: string]: DayPlanEntity } | null;
  user: Lite<UserEntity> | null;
  onDayPlansUpdated: () => void;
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
      onDayPlansUpdated();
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
      onDayPlansUpdated();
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
      onDayPlansUpdated();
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

  async function handleCreateAbsence() {
    if (!user)
      return;

    var dates = Array.from(selectedDates).map(d => DateTime.fromISO(d));

    await Navigator.view(AbsenceTimeEntity.New({
      user: user,
      startDate: minMax?.min?.toISODate()!,
      endDate: minMax?.max?.toISODate()!,
    }));

    onDayPlansUpdated();
  };

  async function handleExploreAbsence() {
    if (!user)
      return;

    await Finder.explore({
      queryName: AbsenceTimeEntity,
      includeDefaultFilters: false,
      filterOptions: [
        { token: AbsenceTimeEntity.token(a => a.user), value: user },
        //min max intersects with the absence dates
        { token: AbsenceTimeEntity.token(a => a.endDate), operation: "GreaterThanOrEqual", value: minMax?.min },
        { token: AbsenceTimeEntity.token(a => a.startDate), operation: "LessThanOrEqual", value: minMax?.max },
      ]
    });

    onDayPlansUpdated();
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
                onExplore={handleExploreAbsence}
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
              {user && is(AuthClient.currentUser(), user) &&
                <Button
                  variant="secondary"
                  onClick={handleCreateAbsence}
                  disabled={!minMax || !minMax.min || !minMax.max || (minMax.max.diff(minMax.min, "days").days + 1) != selectedDates.size}
                  className="w-100">
                  <FontAwesomeIcon icon="plus" /> {OperationMessage.Create0.niceToString(AbsenceTimeEntity.niceName())}
                </Button>
              }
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
  onExplore?: () => void;
}

export function SelectedDaysItem({ color, title, hours, totalAvailableTime, showBorder, onDelete, onExplore }: SelectedDaysItemProps): React.JSX.Element {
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
      {onExplore && (
        <LinkButton title={EntityControlMessage.Remove.niceToString()} className="sf-line-button sf-find" onClick={onExplore}>
          <FontAwesomeIcon icon="magnifying-glass" />
        </LinkButton>
      )}
    </div>
  );
}
