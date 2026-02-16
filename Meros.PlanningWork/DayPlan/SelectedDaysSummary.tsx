import * as React from 'react';
import { Form } from 'react-bootstrap';
import { DateTime } from 'luxon';
import {
  isWeekendOrHoliday, getTotalAbsence,
  PlanningBar, createPlanningDataFromArray, recalculateRemainingTime, getEffectiveAvailableTime
} from './PlanningBar';
import { Options } from './UserPlanningPage';
import {
  getToString,
  liteKey, Lite, EntityControlMessage, OperationMessage, is, newMListElement
} from '@framework/Signum.Entities';
import { DayPlanEntity, DomainPlanEmbedded, NewUserPlanningModel, PlanningColorBy, UserPlanMessage } from './Meros.PlanningWork.DayPlan';
import { UserEntity, UserMessage } from '@extensions/Signum.Authorization/Signum.Authorization';
import { DayPlanClient } from './DayPlanClient';
import { Button } from 'react-bootstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { LinkButton } from '@framework/Basics/LinkButton';
import { DomainState, IDomainEntity, MemberEntity, ProjectEntity } from '../../Meros.Project/Meros.Project';
import { AbsenceTimeEntity, AbsenceTimeMessage, AbsenceTimeState } from '../Absence/Meros.PlanningWork.Absence';
import { Navigator } from '@framework/Navigator';
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient';import { AuthAdminClient } from '@extensions/Signum.Authorization/AuthAdminClient';
import { Finder } from '@framework/Finder';
import { EntityLine, FindOptionsAutocompleteConfig, NumberLine, TypeContext } from '@framework/Lines';
import { DomainWorkLogMixin, WorkDayModelMessage, WorkLogMessage } from '../../Meros.WorkLogs/Meros.WorkLogs';
import { FindOptions, SearchValue } from '@framework/Search';
import { TypeBadge } from '@framework/Lines/AutoCompleteConfig';
import { useForceUpdate } from '@framework/Hooks';
import { DomainTaskMixin } from '../../Meros.Tasks/Meros.Tasks';
import AutoLineModal from '@framework/AutoLineModal';
import { toNumberFormat } from '@framework/Reflection';
import { OrderPositionType } from '../../Meros.Project/Orders/Meros.Project.Orders';
import { getOrderPositionTypeToColor } from '../../Meros.WorkLogs/WorkLogsClient';
import { PortfolioQuery } from '../../Meros.Project/Portfolio/Meros.Project.Portfolio';

interface SelectedDaysSummaryProps {
  selectedDates: Set<string>;
  dayPlansByDate: { [date: string]: DayPlanEntity } | null;
  colorBy: PlanningColorBy;
  typicalOrderTypes: Record<string, OrderPositionType> | undefined;
  user: Lite<UserEntity> | null;
  onDayPlansUpdated: () => void;
}

export function SelectedDaysSummary({ selectedDates, dayPlansByDate, user, onDayPlansUpdated, typicalOrderTypes, colorBy }: SelectedDaysSummaryProps): React.JSX.Element {

  const [withOvertime, setWithOvertime] = React.useState<boolean>(false);

  const readonly = React.useMemo(() => {
    const ti = DayPlanEntity.typeInfo();
    return ti.maxTypeAllowed == "Read" || ti.minTypeAllowed == "Read" && !is(user, AuthClient.currentUser())
  }, [user]);

  const forceUpdate = useForceUpdate();
  const selectedDayPlans = React.useMemo(() => {
    if (!dayPlansByDate || selectedDates.size === 0) return null;

    return Array.from(selectedDates)
      .filter(date => dayPlansByDate[date])
      .map(date => dayPlansByDate[date]);
  }, [dayPlansByDate, selectedDates]);

  React.useEffect(() => {

    setWithOvertime(selectedDayPlans != null && selectedDayPlans.every(a => isWeekendOrHoliday(a) || getTotalAbsence(a) == a.availableTime));
  }, [selectedDayPlans]);

  const selectedPlanningData = React.useMemo(() => {
    if (!selectedDayPlans || selectedDayPlans.length === 0) return null;
    return createPlanningDataFromArray(selectedDayPlans, typicalOrderTypes);
  }, [selectedDayPlans]);

  const fullyBooked = selectedDayPlans && selectedDayPlans?.length > 0 && selectedDayPlans.every(a => !a.remainingTime && !a.openForWorkTime);

  const selectedDateSubtitle = React.useMemo(() => {
    if (selectedDates.size === 0) return UserPlanMessage.ZeroSelectedDates.niceToString();
    if (selectedDates.size === 1) {
      const date = Array.from(selectedDates)[0];
      return DateTime.fromISO(date).toLocaleString(DateTime.DATE_SHORT);
    }
    return UserPlanMessage._0SelectedDates.niceToString(selectedDates.size);
  }, [selectedDates]);

  const minMax = React.useMemo(() => {
    if (selectedDates.size === 0) return null;
    const dates = Array.from(selectedDates).map(d => DateTime.fromISO(d)).sort((a, b) => a.toMillis() - b.toMillis());
    return { min: dates[0], max: dates[dates.length - 1] };
  }, [selectedDates]);

  const newModel = React.useMemo<NewUserPlanningModel>(() => NewUserPlanningModel.New({ domain: null! }), []);

  const workingInCtx = TypeContext.root(newModel, { frame: undefined });

  async function handleOpenForWork() {
    if (!selectedDayPlans || !user) return;

    selectedDayPlans.forEach(dp => {
      dp.openForWorkTime = dp.remainingTime;
      recalculateRemainingTime(dp);
    });

    await DayPlanClient.API.savePlansUser({
      user: user,
      plans: selectedDayPlans
    });

    onDayPlansUpdated();
  }

  async function handleDeleteOpenForWork() {
    if (!selectedDayPlans || !user) return;

    selectedDayPlans.forEach(dp => {
      dp.openForWorkTime = 0;
      recalculateRemainingTime(dp);
    });

    await DayPlanClient.API.savePlansUser({
      user: user,
      plans: selectedDayPlans
    });

    onDayPlansUpdated();
  }

  async function handleDeleteDomain(domain: Lite<IDomainEntity>) {
    if (!selectedDayPlans || !user) return;

    selectedDayPlans.map(dp => {
      dp.domainPlans.extract(mle => is(mle.element.domain, domain));
      recalculateRemainingTime(dp);
    });

    await DayPlanClient.API.savePlansUser({
      user: user,
      plans: selectedDayPlans
    });

    onDayPlansUpdated();
  }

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


  function getDomainFindOptions(): FindOptions {
    return {
      queryName: PortfolioQuery.Domains,
      includeDefaultFilters: true,
      filterOptions: [
        { token: ProjectEntity.token(a => a.entity.state), value: DomainState.value("Active") },
        { token: ProjectEntity.token(a => a.entity).mixin(DomainTaskMixin).append(a => a.dontShowInMyWorkDropDownMenu), value: false },
        {
          groupOperation: "And",
          filters: [
            { token: ProjectEntity.token(a => a.entity).expression<MemberEntity[]>("Members").element().append(a => a.user), value: user, removeElementWarning: true },
            { token: ProjectEntity.token(a => a.entity).expression<MemberEntity[]>("Members").element().append(a => a.deleted), value: false },
            { token: ProjectEntity.token(a => a.entity).expression<MemberEntity[]>("Members").element().append(a => a.onlyForAccess), value: false },
          ]
        }
      ],
      orderOptions: [],
    };
  }

  const numberFormatter = React.useMemo(() => toNumberFormat("0.00"), []);
  const percentageFormatter = React.useMemo(() => toNumberFormat("P0"), []);

  async function changeTimeModal(type: Lite<IDomainEntity> | "openForWork") {

    const getValue = (d: DayPlanEntity) => {
      if (type == "openForWork")
        return d.openForWorkTime;
      return d.domainPlans.firstOrNull(p => is(p.element.domain, type))?.element.time ?? 0;
    };

    const setValue = (d: DayPlanEntity, value: number) => {
      if (type == "openForWork") {
        d.openForWorkTime = value;
      } else {
        if (value < 0.01) {
          d.domainPlans.extract(p => is(p.element.domain, type));
        } else {
          const plan = d.domainPlans.firstOrNull(p => is(p.element.domain, type));
          if (plan) {
            plan.element.time = value;
            plan.element.modified = true;
          } else {
            d.domainPlans.push(newMListElement(DomainPlanEmbedded.New({
              time: value,
              domain: type
            })));
          }
        }
      }
      
      recalculateRemainingTime(d);
    };

    const available = selectedDayPlans!.sum(a => getEffectiveAvailableTime(a));
    const current = selectedDayPlans!.sum(getValue);
    const remaining = selectedDayPlans!.sum(a => a.remainingTime);

    var label = type == "openForWork" ? DayPlanEntity.nicePropertyName(a => a.openForWorkTime) : getToString(type);

    var newValue = await AutoLineModal.show({
      modalSize: "xs",
      title: label,
      propertyRoute: DayPlanEntity.propertyRouteAssert(a => a.openForWorkTime),
      message: UserPlanMessage.PleaseSelectHowManyHoursFor0YouPlanOnTeSelectedDays.niceToString(label),
      label: label,
      initialValue: current,
      validateValue: (a) => a < 0 ? UserPlanMessage.Negative.niceToString() : a > selectedDates.size * 24 ? UserPlanMessage.MoreThan24hPerDay.niceToString() : undefined,
      customComponent: alp => <NumberLine {...alp}
        helpText={
          <div>
            {available > 0 && (<span className="text-success float-end">{percentageFormatter.format(alp.ctx.value / available)} {DayPlanEntity.nicePropertyName(a => a.availableTime)} {numberFormatter.format(available)} {alp.unit}</span>)}
            {alp.ctx.value > current + remaining && <span className="text-danger">{numberFormatter.format(alp.ctx.value - current - remaining)}h {UserPlanMessage.Overtime.niceToString()}</span>}
          </div>
        } />
    });

    if (newValue == null || !selectedDayPlans || !user)
      return;

    if (newValue < 0)
      newValue = 0;

    const delta = newValue - current;

    if (newValue == 0) {
      selectedDayPlans.forEach(d => setValue(d, 0));
    } else if (delta > 0) {
      let remainingDelta = delta;
      let iterations = 0;
      const maxIterations = 100;

      while (remainingDelta > 0.01 && iterations < maxIterations) {
        iterations++;

        const eligibleDays = selectedDayPlans.filter(d => d.remainingTime > 0.01);

        if (eligibleDays.length === 0) {
          const perDay = remainingDelta / selectedDayPlans.length;
          selectedDayPlans.forEach(d => setValue(d, getValue(d) + perDay));
          break;
        }

        const minRemaining = eligibleDays.min(d => d.remainingTime)!;
        const totalEligibleRemaining = minRemaining * eligibleDays.length;
        const toAdd = Math.min(remainingDelta, totalEligibleRemaining) / eligibleDays.length;

        eligibleDays.forEach(d => setValue(d, getValue(d) + toAdd));

        remainingDelta -= toAdd * eligibleDays.length;
      }
    } else if (delta < 0) {
      let remainingDelta = Math.abs(delta);
      let iterations = 0;
      const maxIterations = 100;

      while (remainingDelta > 0.01 && iterations < maxIterations) {
        iterations++;

        const eligibleDays = selectedDayPlans.filter(d => getValue(d) > 0.01);

        if (eligibleDays.length === 0) {
          break;
        }

        const minTime = eligibleDays.min(a => getValue(a))!;
        const totalEligibleTime = minTime * eligibleDays.length;
        const toRemove = Math.min(remainingDelta, totalEligibleTime) / eligibleDays.length;

        eligibleDays.forEach(d => setValue(d, getValue(d) - toRemove));

        remainingDelta -= toRemove * eligibleDays.length;
      }
    }

    await DayPlanClient.API.savePlansUser({
      user: user,
      plans: selectedDayPlans
    });

    onDayPlansUpdated();
  }




  async function handlePlanSelected() {
    if (!selectedDayPlans || !user || !newModel.domain)
      return;

    const selectedDomain = newModel.domain;

    if (fullyBooked) {

      if (!withOvertime) {
        selectedDayPlans.forEach(dp => {
          dp.domainPlans.clear()
          dp.openForWorkTime = 0;
          recalculateRemainingTime(dp);
          dp.domainPlans.push(newMListElement(DomainPlanEmbedded.New({ time: dp.remainingTime, domain: selectedDomain })));
          recalculateRemainingTime(dp);
        });
      } else {
        var label = getToString(selectedDomain);
        var overtimeValue = await AutoLineModal.show({
          modalSize: "xs",
          title: label,
          propertyRoute: DayPlanEntity.propertyRouteAssert(a => a.openForWorkTime),
          message: UserPlanMessage.PleaseSelectHowManyHoursFor0YouPlanOnTeSelectedDays.niceToString(label),
          label: label + " (" + UserPlanMessage.Overtime.niceToString() + ")",
          initialValue: 0,
          validateValue: (a) => a < 0 ? UserPlanMessage.Negative.niceToString() : a > selectedDates.size * 24 ? UserPlanMessage.MoreThan24hPerDay.niceToString() : undefined,
          customComponent: alp => <NumberLine {...alp}
            helpText={
              <div>
                {<span className="text-warning float-end">{UserPlanMessage.Overtime.niceToString()} {numberFormatter.format(alp.ctx.value / selectedDayPlans.length)} {alp.unit}</span>}
              </div>
            } />
        });

        if (overtimeValue == null)
          return;

        const overtimePerDay = overtimeValue / selectedDayPlans.length;

        for (const dp of selectedDayPlans) {
          const existingPlan = dp.domainPlans.firstOrNull(plan => is(plan.element.domain, selectedDomain));

          if (existingPlan) {
            existingPlan.element.time += overtimePerDay;
            existingPlan.element.modified = true;
           
          } else {
            dp.domainPlans.push(newMListElement(DomainPlanEmbedded.New({ time: overtimePerDay, domain: selectedDomain })));
          }

          recalculateRemainingTime(dp);
        }
      }


    }
    else {

      for (const dp of selectedDayPlans) {
        const existingPlan = dp.domainPlans.firstOrNull(plan => is(plan.element.domain, selectedDomain));

        if (existingPlan) {
          if (dp.remainingTime > 0) {
            existingPlan.element.time += dp.remainingTime;
            existingPlan.element.modified = true;
            dp.remainingTime = 0;
          }

          if (dp.openForWorkTime > 0) {
            existingPlan.element.time += dp.openForWorkTime;
            existingPlan.element.modified = true;
            dp.openForWorkTime = 0;
          }
        } else {
          dp.domainPlans.push(newMListElement(DomainPlanEmbedded.New({ time: (dp.remainingTime ?? 0) + (dp.openForWorkTime ?? 0), domain: selectedDomain })));
          dp.openForWorkTime = 0;
        }

        recalculateRemainingTime(dp);
      }
    }

    await DayPlanClient.API.savePlansUser({
      user: user,
      plans: selectedDayPlans
    });

    onDayPlansUpdated();
  }

  return (
    <>
      <div className="mb-3">
        <h4>{UserPlanMessage.UserPlanning.niceToString()}</h4>
        <h6 className="text-muted">{selectedDateSubtitle}</h6>
      </div>

      {selectedPlanningData && (
        <div className="mb-3">
          <PlanningBar data={selectedPlanningData} colorBy={colorBy} />
          <div className="mt-3">
            {selectedPlanningData.domainEntries.map(entry => {

              const color = colorBy == "Project" ? 
                Options.getDomainColor(entry.domain) : 
                getOrderPositionTypeToColor(typicalOrderTypes?.[liteKey(entry.domain)]);

              return (
                <SelectedDaysItem
                  key={liteKey(entry.domain)}
                  color={color}
                  title={getToString(entry.domain)}
                  hours={entry.totalTime}
                  onDelete={readonly ? undefined :  () => handleDeleteDomain(entry.domain)}
                  totalAvailableTime={selectedPlanningData.totalAvailableTime}
                  onChange={() => changeTimeModal(entry.domain)}
                />
              );
            })}
            {selectedPlanningData.totalOpenForWork > 0 && (
              <SelectedDaysItem
                color={Options.openForWorkColor}
                title={UserPlanMessage.OpenForWork.niceToString()}
                hours={selectedPlanningData.totalOpenForWork}
                totalAvailableTime={selectedPlanningData.totalAvailableTime}
                onDelete={readonly ? undefined : handleDeleteOpenForWork}
                onChange={() => changeTimeModal("openForWork")}
              />
            )}
            {selectedPlanningData.totalRemaining > 0 && (
              <SelectedDaysItem
                color={Options.remainingColor}
                title={UserPlanMessage.RemainingTime.niceToString()}
                hours={selectedPlanningData.totalRemaining}
                totalAvailableTime={selectedPlanningData.totalAvailableTime}
                showBorder={true}
              />
            )}
            {selectedPlanningData.totalAbsence > 0 && (
              <SelectedDaysItem
                color={Options.absenceColor}
                title={UserPlanMessage.Absence.niceToString()}
                hours={selectedPlanningData.totalAbsence}
                explore={user && <SearchValue isLink isBadge="MoreThanZero" onExplored={onDayPlansUpdated} findOptions={{
                  queryName: AbsenceTimeEntity,
                  includeDefaultFilters: false,
                  filterOptions: [
                    { token: AbsenceTimeEntity.token(a => a.user), value: user },
                    { token: AbsenceTimeEntity.token(a => a.state), operation: "DistinctTo", value: AbsenceTimeState.value("Deleted") },
                    //min max intersects with the absence dates
                    { token: AbsenceTimeEntity.token(a => a.endDate), operation: "GreaterThanOrEqual", value: minMax?.min },
                    { token: AbsenceTimeEntity.token(a => a.startDate), operation: "LessThanOrEqual", value: minMax?.max },
                  ]
                }} />}
                totalAvailableTime={selectedPlanningData.totalAvailableTime}
              />
            )}
             {selectedPlanningData.totalWeekendOrHolidays > 0 && (
              <SelectedDaysItem
                color={Options.weekendOrHolidayColor}
                title={UserPlanMessage.WeekendsAndHolidays.niceToString()}
                hours={selectedPlanningData.totalWeekendOrHolidays}
                totalAvailableTime={selectedPlanningData.totalAvailableTime}
              />
            )}
          </div>
          <div className="row mt-4">
            <div className="col-sm-6">
            {!readonly &&
                <Button
                  variant="primary"
                  onClick={handleOpenForWork}
                  disabled={!selectedDayPlans || selectedDayPlans.length === 0 || !user || selectedPlanningData?.totalRemaining === 0}
                  className="w-100 mt-3 d-flex align-items-center justify-content-center">
                  <div style={{
                    display: 'inline-block',
                    width: '16px',
                    height: '16px',
                    borderRadius: '50%',
                    background: Options.openForWorkColor,
                    marginRight: '8px',
                    flexShrink: 0,
                    border: '1px solid white'
                  }} /> {UserPlanMessage.OpenForWork.niceToString()}
                </Button>
              }
              {user && is(AuthClient.currentUser(), user) &&
                <Button
                  variant="secondary"
                  onClick={handleCreateAbsence}
                  disabled={!minMax || !minMax.min || !minMax.max || (minMax.max.diff(minMax.min, "days").days + 1) != selectedDates.size}
                  className="w-100 mt-3">
                  <FontAwesomeIcon icon="umbrella-beach" /> {OperationMessage.Create0.niceToString(AbsenceTimeEntity.niceName())}
                </Button>
              }
            </div>
            {!readonly &&
              <div className="col-sm-6 pt-2">
                <EntityLine ctx={workingInCtx.subCtx(a => a.domain)} findOptions={getDomainFindOptions()} formGroupStyle="Basic"
                  onChange={forceUpdate}
                  autocomplete={new FindOptionsAutocompleteConfig(getDomainFindOptions(), {
                    minLength: 0,
                    customRenderItem: (row, rt, hl) => {

                      var toStr = getToString(row.entity!);
                      var html = Navigator.renderLite(row.entity!, hl);
                      return <span title={toStr}><span style={{ backgroundColor: Options.getDomainColor(row.entity as Lite<IDomainEntity>) }} className="a-circle"></span> {html} <TypeBadge entity={row.entity!} /></span>;
                    }
                  })} />
                <Button
                  variant="success"
                  onClick={handlePlanSelected}
                  disabled={selectedDates.size == 0 || !newModel.domain}
                  className="w-100">
                  <FontAwesomeIcon icon="hammer" /> {fullyBooked ? UserPlanMessage.Replace.niceToString() : UserPlanMessage.Add.niceToString()}
                </Button>
                {fullyBooked && <Form.Check className="float-end" checked={withOvertime} onChange={() => setWithOvertime(!withOvertime)} label={UserPlanMessage.Overtime.niceToString()} />}
              </div>
            }
          </div>
        </div>
      )}
    </>
  );
}

interface SelectedDaysItemProps {
  color?: string;
  title: string;
  hours: number;
  totalAvailableTime: number;
  showBorder?: boolean;
  onDelete?: () => void;
  explore?: React.ReactElement | null;
  onChange?: () => void;
}

export function SelectedDaysItem({ color, title, hours, totalAvailableTime, showBorder, onDelete, explore, onChange }: SelectedDaysItemProps): React.JSX.Element {
  const formatter = React.useMemo(() => toNumberFormat("0.00"), []);
  const percentageFormatter = React.useMemo(() => toNumberFormat("P0"), []);
  

  return (
    <div className="d-flex align-items-center mb-2">
      <div
        style={{
          width: '16px',
          height: '16px',
          borderRadius: '50%',
          background: color,
          border: showBorder ? '1px solid var(--bs-border-color)' : undefined,
          marginRight: '8px',
          flexShrink: 0
        }}
      />
      <div className="flex-grow-1">
        <div>{title}</div>
        <div className="text-muted small">
          {formatter.format(hours)}h ({percentageFormatter.format(hours / totalAvailableTime)}) {onChange && <LinkButton title={EntityControlMessage.Edit.niceToString()} className="sf-line-button sf-view" onClick={onChange}>
            <FontAwesomeIcon icon="pencil-alt" />
          </LinkButton> }
        </div>
      </div>
      {onDelete && (
        <LinkButton title={EntityControlMessage.Remove.niceToString()} className="btn-outline-secondary btn-sm btn" onClick={onDelete}>
          <FontAwesomeIcon icon="trash-alt" />
        </LinkButton>
      )}
      {explore}
    </div>
  );
}

