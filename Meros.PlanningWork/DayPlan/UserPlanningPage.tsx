import { DateTime } from 'luxon'
import * as React from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { TypeContext, EntityLine, DateTimeLine,EnumLine } from '@framework/Lines'
import { useAPI,
useAPIWithReload, useForceUpdate } from '@framework/Hooks'
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization'
import { newLite } from '@framework/Reflection'
import { Navigator } from '@framework/Navigator'
import { Finder } from '@framework/Finder'
import * as AppContext from '@framework/AppContext'
import { PlanningColorBy,
UserPlanningModel,UserPlanningRequest, ResourcePlanMessage } from './Meros.PlanningWork.DayPlan'
import { DayPlanClient } from './DayPlanClient'
import "./DayPlan.css"
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient';
import { Lite, liteKey, toLite } from '@framework/Signum.Entities';
import { UserPlanningCalendar } from './UserPlanningCalendar';
import { DayPlanEntity } from './Meros.PlanningWork.DayPlan';
import { UserContractEntity, UserWorkLogMixin } from '../../Meros.WorkLogs/Meros.WorkLogs';
import { SelectedDaysSummary } from './SelectedDaysSummary';
import { IDomainEntity } from '../../Meros.Project/Meros.Project';
import { LinkButton } from '../../../Framework/Signum/React/Basics/LinkButton';
import { nextStart, previousStart, nextEnd, previousEnd } from './WorkLoadPage';
import { OrderPositionType } from '../../Meros.Project/Orders/Meros.Project.Orders';
import { OrderPositionTypeLegend, DomainLegend, DomainWithHours } from './Legends';

export default function UserPlanningPage(): React.JSX.Element {
  const params = useParams() as { userId?: string };
  const [searchParams] = useSearchParams();
  const forceUpdate = useForceUpdate();

  const model = React.useMemo(() => {

    const startDate = searchParams.get('startDate') ?? DateTime.now().startOf("month").toISODate()!;
    const endDate = searchParams.get('endDate') ?? DateTime.fromISO(startDate).plus({ "month": 1 }).endOf("month").toISODate()!;
    const colorBy = searchParams.get('colorBy') as PlanningColorBy | undefined;
    const userLite = params.userId ? newLite(UserEntity, params.userId) : toLite(AuthClient.currentUser());

    return UserPlanningModel.New({
      user: userLite,
      startDate: startDate,
      endDate: endDate,
      colorBy: "Project"
    });
  }, [params.userId, searchParams]);

  

  const selectedMin = searchParams.get('selectedMin');
  const selectedMax = searchParams.get('selectedMax');

  Navigator.useFillToString(model.user);

  var availableTime = Finder.useInDB(model.user, UserEntity.token(a => a.entity).mixin(UserWorkLogMixin).append(a => a.contract?.entity?.averageWorkDay));

  const ctx = TypeContext.root(model, { formGroupStyle: 'Basic' });

  React.useEffect(() => {
    if (model.user && model.user.id != params.userId 
      && model.startDate && model.startDate != searchParams.get('startDate') 
      && model.endDate && model.endDate != searchParams.get('endDate')) {
      AppContext.navigate(DayPlanClient.userQueryUrl(model.user, model.startDate, model.endDate), { replace: true });
    }
  }, [model.user, model.startDate, model.endDate]);

  const [dayPlans, reloadDayPlans] = useAPIWithReload(
    () => {
      if (!(model.user && model.startDate && model.endDate))
        return null;

      return DayPlanClient.API.usersPlans(UserPlanningRequest.New({
          user: model.user,
          startDate: model.startDate,
          endDate: model.endDate,
        }));
    },
    [model.user, model.startDate, model.endDate],
    { avoidReset: true }
  );

  const allDomains = dayPlans?.flatMap(a => a.domainPlans.map(dp => dp.element.domain)).distinctBy(a => liteKey(a));
  const allDomainsKey = allDomains?.groupBy(a => a.EntityType).orderBy(a => a.key).map(gr => gr.key + ":" + gr.elements.orderBy(a => a.id).map(a => a.id).join(",")).join("\n");

  const typicalOrderTypes = useAPI(() => DayPlanClient.getTypicalOrderTypes(allDomains ?? []), [allDomainsKey]);

  // Calculate total hours per domain for legend
  const domainsWithHours = React.useMemo<DomainWithHours[] | null>(() => {
    if (!dayPlans)
      return null;

    const hoursMap = new Map<string, number>();

    dayPlans.forEach(dayPlan => {
      dayPlan.domainPlans.forEach(dp => {
        const key = liteKey(dp.element.domain);
        hoursMap.set(key, (hoursMap.get(key) ?? 0) + dp.element.time);
      });
    });

    return allDomains?.map(domain => ({
      domain: domain,
      totalHours: hoursMap.get(liteKey(domain)) ?? 0
    })) ?? [];
  }, [dayPlans, allDomains]);

  const days = React.useMemo(() => {
    const result: string[] = [];
    const start = DateTime.fromISO(model.startDate);
    const end = DateTime.fromISO(model.endDate);
    const numDays = Math.floor(end.diff(start, 'days').days);
    
    for (let i = 0; i <= numDays; i++) {
      result.push(start.plus({ day: i }).toISODate()!);
    }
    return result;
  }, [model.startDate, model.endDate]);

  const dayPlansByDate = React.useMemo(() => {

    if (availableTime == null)
      return null;

    if (dayPlans == null)
      return null;

    const realDayPlans = dayPlans.toObject(a => a.date);

    return days.toObject(d => d, d => realDayPlans[d] ?? DayPlanEntity.New({
      date: d,
      availableTime: availableTime!,
      remainingTime: DateTime.fromISO(d).isWeekend ? 0 : availableTime!,
      user: model.user
    }));

  }, [dayPlans, days, availableTime]);

  // Multi-select state
  const [selectedDates, setSelectedDates] = React.useState<Set<string>>(new Set());

  // Track if we've already applied the initial selection from query params
  const hasAppliedInitialSelection = React.useRef(false);

  // Clear selected dates that are outside the current range
  React.useEffect(() => {
    setSelectedDates(prev => {
      const start = DateTime.fromISO(model.startDate);
      const end = DateTime.fromISO(model.endDate);
      const filtered = new Set<string>();

      prev.forEach(date => {
        const dt = DateTime.fromISO(date);
        if (dt >= start && dt <= end) {
          filtered.add(date);
        }
      });

      // Only update if something changed
      if (filtered.size !== prev.size) {
        return filtered;
      }
      return prev;
    });
  }, [model.startDate, model.endDate]);

  // Auto-select dates from selectedMin/selectedMax query parameters (only once on mount)
  React.useEffect(() => {
    if (selectedMin && selectedMax && dayPlansByDate && !hasAppliedInitialSelection.current) {
      const minDate = DateTime.fromISO(selectedMin);
      const maxDate = DateTime.fromISO(selectedMax);
      const newSelected = new Set<string>();

      days.forEach(day => {
        const date = DateTime.fromISO(day);
        const dayPlan = dayPlansByDate[day];

        // Select if within range, not weekend, and not holiday
        if (date >= minDate && date <= maxDate && 
            date.weekday < 6 && 
            dayPlan && !dayPlan.isHolidayFromCalendar) {
          newSelected.add(day);
        }
      });

      setSelectedDates(newSelected);
      hasAppliedInitialSelection.current = true;
    }
  }, [selectedMin, selectedMax, dayPlansByDate, days]);

  function arrowStyle(): React.CSSProperties {
    return {
      marginLeft: "5px",
      marginRight: "5px",
      marginBottom: "5px",
      color: "var(--bs-tertiary-color)",
      fontSize: "1.5em",
    }
  }

  return (
    <div className="container-fluid">
      <div className="row">
        <div className="col-sm-4 p-3" style={{ minHeight: '100vh' }}>
          <SelectedDaysSummary 
            selectedDates={selectedDates}
            dayPlansByDate={dayPlansByDate}
            user={model.user}
            colorBy={model.colorBy}
            onDayPlansUpdated={reloadDayPlans}
            typicalOrderTypes={typicalOrderTypes}
          />
        </div>

        <div className="col-sm-8 p-3">
          <div className="row mb-3">
            <div className="col-sm-4">
              <EntityLine ctx={ctx.subCtx(m => m.user)} onChange={forceUpdate} 
                helpText={
                  availableTime === undefined ? null :
                  availableTime === null ? <span className="text-danger">No {UserEntity.mixinNicePropertyName(UserWorkLogMixin, wlm => wlm.contract)}</span>: 
                   <span className="text-success">{UserContractEntity.nicePropertyName(wlm => wlm.averageWorkDay)}: {availableTime}{UserContractEntity.memberInfo(wlm => wlm.averageWorkDay).unit}s</span>
              } />
            </div>
            <div className="col-sm-2">
              <EnumLine ctx={ctx.subCtx(m => m.colorBy)} onChange={forceUpdate}  />
            </div>
            <div className="col-sm-3">
              <div className="d-flex align-items-end">
                <LinkButton className="me-1" title={ResourcePlanMessage.Previous.niceToString()} onClick={() => { ctx.value.startDate = previousStart(ctx.value.startDate, 'month'); forceUpdate(); }} style={arrowStyle()}>
                  <FontAwesomeIcon aria-hidden={true} icon="circle-arrow-left" />
                </LinkButton>

                <DateTimeLine ctx={ctx.subCtx(m => m.startDate)} onChange={forceUpdate} />

                <LinkButton title={ResourcePlanMessage.Next.niceToString()} onClick={() => { ctx.value.startDate = nextStart(ctx.value.startDate, 'month'); forceUpdate(); }} style={arrowStyle()}>
                  <FontAwesomeIcon aria-hidden={true} icon="circle-arrow-right" />
                </LinkButton>
              </div>
            </div>

            <div className="col-sm-3">
              <div className="d-flex align-items-end">
                <LinkButton className="me-1" title={ResourcePlanMessage.Previous.niceToString()} onClick={() => { ctx.value.endDate = previousEnd(ctx.value.endDate, 'month'); forceUpdate(); }} style={arrowStyle()}>
                  <FontAwesomeIcon aria-hidden={true} icon="circle-arrow-left" />
                </LinkButton>

                <DateTimeLine ctx={ctx.subCtx(m => m.endDate)} onChange={forceUpdate} />

                <LinkButton title={ResourcePlanMessage.Next.niceToString()} onClick={() => { ctx.value.endDate = nextEnd(ctx.value.endDate, 'month'); forceUpdate(); }} style={arrowStyle()}>
                  <FontAwesomeIcon aria-hidden={true} icon="circle-arrow-right" />
                </LinkButton>
              </div>
            </div>

       
          </div>
          {model.user && (
            <UserPlanningCalendar 
              startDate={model.startDate}
              endDate={model.endDate}
              colorBy={model.colorBy}
              typicalOrderTypes={typicalOrderTypes}
              dayPlansByDate={dayPlansByDate}
              selectedDates={selectedDates}
              setSelectedDates={setSelectedDates}
            />
          )}


          {model.colorBy === 'TypicalOrderType' && <OrderPositionTypeLegend />}
          {model.colorBy === 'Project' && domainsWithHours && <DomainLegend domains={domainsWithHours} />}
        </div>
      </div>
    </div>
  );
}

export namespace Options {

  export let projectColors: string[] = "#750b1c #a4262c #d13438 #ca5010 #986f0b #498205 #0b6a0b #038387 #005b70 #0078d4 #004e8c #4f6bed #5c2e91 #8764b8 #881798 #c239b3 #e3008c #8e562e".split(" ");

  export let absenceColor = "rgb(128 128 128 / 35%)";
  export let weekendOrHolidayColor = "rgb(128 128 128 / 15%)";
  export let openForWorkColor = `repeating-linear-gradient(135deg, 
    var(--bs-body-color), 
    var(--bs-tertiary-color) 5px, 
    var(--bs-body-bg) 5px, 
    var(--bs-body-bg) 10px)`; 
  export let remainingColor = "var(--bs-body-bg)";

  // Cache for domain colors
  const domainColorCache = new Map<string, string>();

  function hashLiteKey(key: string): number {
    let hash = 0;
    for (let i = 0; i < key.length; i++) {
      const char = key.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return Math.abs(hash);
  }
  
  export function getDomainColor(u: Lite<IDomainEntity>): string {
    const liteKey = u.EntityType + ";" + u.id;
    
    // Check cache first
    let color = domainColorCache.get(liteKey);
    if (color === undefined) {
      const hash = hashLiteKey(liteKey);
      color = projectColors[hash % projectColors.length];
      domainColorCache.set(liteKey, color);
    }

    return color;
  }

  const domainColorIndexCache = new Map<string, number>();

  export function getDomainColorIndex(u: Lite<IDomainEntity>): number {
    const liteKey = u.EntityType + ";" + u.id;
    
    // Check cache first
    let index = domainColorIndexCache.get(liteKey);
    if (index === undefined) {
      const hash = hashLiteKey(liteKey);
      index = hash % projectColors.length;
      domainColorIndexCache.set(liteKey, index);
    }

    return index;
  }
}
