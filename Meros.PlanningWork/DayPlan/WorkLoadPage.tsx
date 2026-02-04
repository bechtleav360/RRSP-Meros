import { DateTime, Interval } from 'luxon'
import * as React from 'react'
import { useLocation } from 'react-router'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { TypeContext, AutoLine, EntityLine, DateTimeLine, EnumLine, OptionItem, EntityCombo } from '@framework/Lines'
import { useAPI, useForceUpdate } from '@framework/Hooks'
import { UserEntity,UserState } from '@extensions/Signum.Authorization/Signum.Authorization'
import { getMixin, getToString, is, isLite, JavascriptMessage, Lite, liteKey, parseLite, SearchMessage, toLite } from '@framework/Signum.Entities'
import { GraphExplorer, toNumberFormat } from '@framework/Reflection'
import { Navigator } from '@framework/Navigator'
import { Finder } from '@framework/Finder'
import { classes, Dic, softCast } from '@framework/Globals'
import { EntityLink } from '@framework/Search'
import * as AppContext from '@framework/AppContext'
import { QueryString } from '@framework/QueryString'
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient'
import "./DayPlan.css"
import { SmallProfilePhoto } from '@extensions/Signum.Authorization/Templates/ProfilePhoto'
import { HolidayCalendarEntity } from '@extensions/Signum.Scheduler/Signum.Scheduler'
import { LabelEntity, LabelKind } from '../../Meros.Tasks/Meros.Tasks'
import { IDomainEntity,
ProjectEntity, PlanningGroupEntity, UserProjectMixin, OrganizationalUnitEntity } from '../../Meros.Project/Meros.Project'
import { UserWorkLogMixin } from '../../Meros.WorkLogs/Meros.WorkLogs'
import { getUserInitials } from '@extensions/Signum.Authorization/Templates/UserCircle'
import { AccessibleRow, AccessibleTable } from '@framework/Basics/AccessibleTable'
import { LinkButton } from '@framework/Basics/LinkButton'
import { DayPlanEntity, OverviewPlanRequest, OverviewViewType, WorkLoadMessage, UserPlanMessage, UserWorkLoadModel } from './Meros.PlanningWork.DayPlan'
import { DayPlanClient, DomainWithType, OverviewPlanResponse, TimeResponse, UserPlanningResponse } from './DayPlanClient';
import { PlanningBar, PlanningData,PlanningDomainEntry } from './PlanningBar';
import { OrderPositionTypeLegend, DomainLegend, DomainWithHours } from './Legends';
import { Options } from './UserPlanningPage';


export default function WorkLoadPage(): React.JSX.Element {
  const forceUpdate = useForceUpdate();

  const location = useLocation();

  var model = React.useMemo(() => {
    var m = getModelFromSearch(location.search);
    return m;
  }, [location.search]);

  var ctx = TypeContext.root(model).subCtx({ formGroupStyle: 'Basic' });

  React.useEffect(() => {
    var sm = getModelFromSearch(location.search);
    if (
      model.startDate != sm.startDate ||
      model.endDate != sm.endDate ||
      model.viewType != sm.viewType ||
      model.colorBy != sm.colorBy ||
      !is(model.userOrGroup, sm.userOrGroup))
      AppContext.navigate("/WorkLoad?" + getSearchFromModel(model), { replace: true });
  }, [model.startDate, model.endDate, model.viewType, model.colorBy, model.userOrGroup]);

  var users = softCast<UserInfo[] | undefined | null>(Finder.useResultTableTyped(model.userOrGroup && {
    queryName: UserEntity,
    filterOptions: [
      !UserEntity.isLite(model.userOrGroup) ?
        { token: UserEntity.token(a => a.state), value: UserState.value("Active") } 
        : undefined,

      UserEntity.isLite(model.userOrGroup) ? { token: UserEntity.token(u => u.entity), value: model.userOrGroup } :
        PlanningGroupEntity.isLite(model.userOrGroup) ? { token: UserEntity.token(u => u.entity).expression<PlanningGroupEntity[]>("PlanningGroups").any(), value: model.userOrGroup } :
          OrganizationalUnitEntity.isLite(model.userOrGroup) ? { token: UserEntity.token(u => u.entity).mixin(UserProjectMixin).append(u => u.organizationalUnit), value: model.userOrGroup } :
            undefined,
    ],
  }, 
    {
      user: UserEntity.token(a => a.entity),
      averageWorkDay: UserEntity.token(a => a.entity).mixin(UserWorkLogMixin).append(u => u.contract!.entity!.averageWorkDay),
    }));

  const holidays = useAPI(() => getHolidays(model), [model.startDate, model.endDate]);

  const overview = useAPI<OverviewPlanResponse | null>((signal, oldData) => !(model.startDate && model.endDate && model.userOrGroup) ? null :DayPlanClient.API.overviewPlans(OverviewPlanRequest.New({
    startDate: model.startDate,
    endDate: model.endDate,
    userOrGroup: model.userOrGroup,
    viewType: model.viewType,
  })), [model.startDate, model.endDate, model.userOrGroup, model.viewType], { avoidReset: true });

  // Calculate total hours per domain for legend
  const domainsWithHours = React.useMemo<DomainWithHours[] | null>(() => {
    if (!overview)
      return null;

    const hoursMap = overview.plans
      .flatMap(plan => Object.values(plan.times))
      .flatMap(a => Object.entries(a.domainTimes ?? {}))
      .groupBy(([key, value]) => key, k => k, ([key, value]) => value)
      .toMap(a => a.key, a => a.elements.sum());

    return overview.domains
      .map(dt => ({
        domain: dt.domain,
        totalHours: hoursMap.get(liteKey(dt.domain)) ?? 0
      }));
  }, [overview]);

  function arrowStyle(): React.CSSProperties {
    return {
      marginLeft: "5px",
      marginRight: "5px",
      marginBottom: "5px",
      color: "var(--bs-tertiary-color)",
      fontSize: "1.5em",
    }
  }
  const unit = ctx.value.viewType === 'Weekly' ? 'week' : 'month';

  return (
    <div>
      <h3 className="my-2 display-6"><span>{WorkLoadMessage.WorkLoads.niceToString()}</span></h3>
      <div className="row ">
        <div className="col-sm-3">
          <EntityLine ctx={ctx.subCtx(m => m.userOrGroup)} onChange={forceUpdate} mandatory />
        </div>
        <div className="col-sm-2">
          <EnumLine ctx={ctx.subCtx(m => m.viewType)} onChange={(val) => {
            try {
              window.localStorage.setItem("PlanningViewType", val.newValue);
            } catch (e) { }

            forceUpdate();
          }} />
        </div>
        <div className="col-sm-2">
          <EnumLine ctx={ctx.subCtx(m => m.colorBy)} onChange={forceUpdate} />
        </div>
        <div className="col-sm-2">
          <div className="d-flex align-items-end">
            <LinkButton className="me-1" title={WorkLoadMessage.Previous.niceToString()} onClick={() => { ctx.value.startDate = previousStart(ctx.value.startDate, unit); forceUpdate(); }} style={arrowStyle()}>
              <FontAwesomeIcon aria-hidden={true} icon="circle-arrow-left" />
            </LinkButton>

            <DateTimeLine ctx={ctx.subCtx(m => m.startDate)} calendarAlignEnd onChange={forceUpdate} />
            <LinkButton title={WorkLoadMessage.Next.niceToString()} onClick={() => {  ctx.value.startDate = nextStart(ctx.value.startDate, unit); forceUpdate(); }} style={arrowStyle()}>
              <FontAwesomeIcon aria-hidden={true} icon="circle-arrow-right" />
            </LinkButton>
          </div>
        </div>
        <div className="col-sm-2">
          <div className="d-flex align-items-end">
            <LinkButton className="me-1" title={WorkLoadMessage.Previous.niceToString()} onClick={() => { ctx.value.endDate = previousEnd(ctx.value.endDate, unit); forceUpdate(); }} style={arrowStyle()}>
              <FontAwesomeIcon aria-hidden={true} icon="circle-arrow-left" />
            </LinkButton>
            <DateTimeLine ctx={ctx.subCtx(m => m.endDate)} calendarAlignEnd onChange={forceUpdate} />
            <LinkButton title={WorkLoadMessage.Next.niceToString()} onClick={() => { ctx.value.endDate = nextEnd(ctx.value.endDate, unit); forceUpdate(); }} style={arrowStyle()}>
              <FontAwesomeIcon aria-hidden={true} icon="circle-arrow-right" />
            </LinkButton>
          </div>
        </div>
      </div>
      {users && holidays && Boolean(model.startDate) && Boolean(model.endDate) && <WorkLoad
        model={model}
        overview={overview}
        users={users}
        holidays={holidays}
      />}

      {model.colorBy === 'TypicalOrderType' && <OrderPositionTypeLegend />}
      {model.colorBy === 'Project' && domainsWithHours && <DomainLegend domains={domainsWithHours} />}
    </div>
  );
}

interface PlanRange {
  start: string;
  end: string;
  key: string;
  days: Array<string>;
  workingDays: number;
}

function allDays(startDate: string, endDate: string): string[] {

  var start = DateTime.fromISO(startDate);
  var end = DateTime.fromISO(endDate);
  const numDays = Interval.fromDateTimes(start, end).length('day');
  const days: Array<string> = [];
  for (let i = 0; i <= numDays; i++) {
    days.push(start.plus({ day: i }).toISODate()!);
  }
  return days;
}

function WorkLoad(p: {
  model: UserWorkLoadModel,
  overview: OverviewPlanResponse | null | undefined,
  users: UserInfo[],
  holidays: Set<string>
}) {

  const viewType = p.model.viewType;

  const days = allDays(p.model.startDate, p.model.endDate);

  const ranges = days
    .groupBy(a => DateTime.fromISO(a).startOf(viewType == 'Weekly' ? 'week' : 'month').toISODate()!)
    .map<PlanRange>(gr => ({
      key: gr.key,
      start: gr.elements.first(),
      end: gr.elements.last(),
      days: gr.elements,
      workingDays: gr.elements.count(d => DateTime.fromISO(d).weekday < 6 && !p.holidays.has(d)),
    }));

  const format = toNumberFormat("P0");

  const userPlans = p.overview?.plans.toMap(a => liteKey(a.user));

  const domains = p.overview?.domains.toMap(a => liteKey(a.domain));

  return (
    <div className={classes("mt-3")} style={{ maxHeight: '75vh', overflow: 'auto', width: 'fit-content' }} >
      {ranges && ranges.length > 0 &&
        <AccessibleTable
          aria-label={UserWorkLoadModel.niceName()}
          className="table table-hover-soft"
          style={{ width: "initial" }}
          mapCustomComponents={new Map([[RenderPlannedPercent, "tr"]])}
          multiselectable={false}>
          <thead className="align-middle text-center" style={{ position: 'sticky', top: 0, zIndex: 1 }}>
            <tr>
              <th style={{ minWidth: '250px' }} scope="col">{UserEntity.nicePluralName()}&nbsp;
              </th>
              {ranges.map(range => {
                const startDate = DateTime.fromISO(range.start);
                const endDate = DateTime.fromISO(range.end);

                const isWeekly = viewType == OverviewViewType.value('Weekly');

                return (
                  <th key={range.start}
                    style={{ maxWidth: '150px!important' }} scope="col">
                    <div>{isWeekly ? `${UserPlanMessage.WN.niceToString()} ${startDate.weekNumber}` : startDate.toFormat("MMMM")}
                    </div>
                    <div style={{ fontSize: '0.85em', fontWeight: 'normal', whiteSpace: "nowrap" }}>
                      <span className={startDate.equals(startDate.startOf(isWeekly ? 'week' : 'month')) ? "text-muted" : ""} title={startDate.toFormat("DDDD")}>
                        {startDate.toFormat(isWeekly ? 'dd MMM' : "EEE dd")}
                      </span>
                      {" - "}
                      <span className={endDate.equals(endDate.endOf(isWeekly ? 'week' : 'month').startOf('day')) ? "text-muted" : ""} title={endDate.toFormat("DDDD")}>
                        {endDate.toFormat(isWeekly ? 'dd MMM' : "EEE dd")}
                      </span>
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
          {p.users.map(u => <RenderPlannedPercent 
            userInfo={u} 
            model={p.model} 
            ranges={ranges} 
            userPlan={userPlans == undefined ? undefined : (userPlans.get(liteKey(u.user)) ?? null)} 
            domains={domains} />)}
          </tbody>
        </AccessibleTable>}
    </div>
  );
}

function RenderPlannedPercent( p : {
  userInfo: UserInfo, 
  model: UserWorkLoadModel,
  ranges: PlanRange[], 
  userPlan: UserPlanningResponse | undefined | null,
  domains: Map<string, DomainWithType> | undefined
}): React.ReactNode {

  return (
      <AccessibleRow key={p.userInfo.user.id} >
          <td className="ps-5" style={{ whiteSpace: 'nowrap' }}>
            <LinkButton className="d-flex align-items-center"
              title={undefined}
              onClick={e => {
                const url = DayPlanClient.userQueryUrl(p.userInfo.user, p.model.startDate, p.model.endDate);
                  window.open(AppContext.toAbsoluteUrl(url));


              }}> <SmallProfilePhoto user={p.userInfo.user} className="me-2" /> {getToString(p.userInfo.user)}</LinkButton>
          </td>
          {p.ranges.map(range => {
            return (
              <td key={range.start} className="align-middle text-end" style={{ padding: "2px" }}>
                {p.userPlan && p.domains && (
                  <div 
                    onClick={(e) => {
                      const url = DayPlanClient.userQueryUrl(p.userInfo.user, p.model.startDate, p.model.endDate,
                        { min: range.start, max: range.end });
                        window.open(AppContext.toAbsoluteUrl(url));
                    }}
                    style={{ cursor: 'pointer' }}
                  >
                    <PlanningBar 
                      data={getPlanningDataFromPlanRange(range, p.userInfo.averageWorkDay, p.userPlan?.times[range.key] ?? null, p.domains)} 
                      colorBy={p.model.colorBy}
                    />
                  </div>
                )}
              </td>);
          })}
        </AccessibleRow>
    );
}

function getPlanningDataFromPlanRange(range: PlanRange, averageWorkDay: number, timeResponse: TimeResponse | null, domains: Map<string, DomainWithType>) : PlanningData {

  const totalAvailableTime = averageWorkDay * range.workingDays;
  const totalHolidaysOrWeekends = 0; // averageWorkDay * range.days.length - range.workingDays;

  if (!timeResponse) {
    return {
      totalAvailableTime: totalAvailableTime,
      totalWeekendOrHolidays: totalHolidaysOrWeekends,
      domainEntries: [],
      totalOpenForWork: 0,
      totalAbsence: 0, 
      totalRemaining: totalAvailableTime,
    };
  }


  var domainEntries = Dic.map(timeResponse.domainTimes ?? {}, (key, value) => { 
    var dt = domains.get(key)!;
    return softCast<PlanningDomainEntry>({
      domain: dt.domain,
      typicalOrderType: dt.typicalOrderType,
      totalTime: value
    });
  });

  const totalAbsence = (timeResponse.otherAbsenceTime ?? 0) - (timeResponse.outlookAbsenceTime ?? 0);
  const openForWorkTime = timeResponse.openForWorkTime ?? 0;
  const effectiveAvailableTime = totalAvailableTime - totalAbsence;
  const totalRemaining = effectiveAvailableTime - openForWorkTime - domainEntries.sum(a => a.totalTime) ;

  return {
    totalAvailableTime: totalAvailableTime,
    totalWeekendOrHolidays: totalHolidaysOrWeekends,
    totalOpenForWork: openForWorkTime,
    totalAbsence: totalAbsence, 
    domainEntries: domainEntries,
    totalRemaining: totalRemaining,
  };
}

export interface ProjectSprintInfo {
  project: Lite<ProjectEntity>;
  level: number;
  sprints: SprintInfo[];
}

export interface SprintInfo {
  sprintStart: string;
  sprintEnd: string;
  label: Lite<LabelEntity>;
}

function clearAsNull(p: DayPlanEntity | undefined | null): DayPlanEntity | undefined | null {
  if (p == null)
    return null;
  if (p.availableTime == 0 && p.domainPlans.length == 0)
    return null;

  return p;
}


function getModelFromSearch(search: string): UserWorkLoadModel {

  var p = QueryString.parse(search);

  const defaultStartDate = DateTime.now().startOf("month").toISODate()!;

  var model = UserWorkLoadModel.New({
    startDate: p.startDate ?? defaultStartDate,
    endDate: p.endDate ?? DateTime.fromISO(p.startDate ?? defaultStartDate).plus({ month: 2 }).endOf("month").toISODate()!,
    viewType: OverviewViewType.isDefined(p.viewType) ? p.viewType as OverviewViewType : "Weekly",
    userOrGroup: p.userOrGroup ? parseLite(p.userOrGroup) : null,
    colorBy: (p.colorBy as any) ?? "TypicalOrderType",
  });

  return model;
}

function getSearchFromModel(model: UserWorkLoadModel): string {
  return QueryString.stringify({
    startDate: model.startDate,
    endDate: model.endDate,
    userOrGroup: model.userOrGroup && liteKey(model.userOrGroup),
    viewType: model.viewType,
    colorBy: model.colorBy,
  });
}

interface UserInfo {
  user: Lite<UserEntity>;
  averageWorkDay: number;
}



async function getHolidays(model: UserWorkLoadModel): Promise<Set<string>> {
  var rows = Finder.getResultTable({
    queryName: HolidayCalendarEntity,
    filterOptions: [
      { token: HolidayCalendarEntity.token(a => a.entity.holidays).element().append(h => h.date), operation: 'GreaterThanOrEqual', value: model.startDate },
      { token: HolidayCalendarEntity.token(a => a.entity.holidays).element().append(h => h.date), operation: 'LessThanOrEqual', value: model.endDate },
    ],
    columnOptionsMode: "ReplaceAll",
    columnOptions: [
      { token: HolidayCalendarEntity.token(a => a.entity.holidays).element().append(h => h.date) },
    ],
  });
  var result = (await rows).rows.map(r => r.columns[0]);
  return new Set<string>(result);
}

export function nextStart(date: string, unit: "week" | "month"): string {
  const day = DateTime.fromISO(date);
  return day.plus({ [unit]: 1 }).startOf(unit).toISODate()!;
}

export function previousStart(date: string, unit: "week" | "month"): string {
  const day = DateTime.fromISO(date);
  return day.equals(day.startOf(unit).startOf('day')) ? 
    day.minus({ [unit]: 1 }).toISODate()! : 
    day.startOf(unit).toISODate()!;
}

export function nextEnd(date: string, unit: "week" | "month"): string {
  const day = DateTime.fromISO(date);
  return day.equals(day.endOf(unit).startOf('day')) ? 
    day.startOf(unit).plus({ [unit]: 1 }).endOf(unit).toISODate()! :
    day.endOf(unit).toISODate()!;
}

export function previousEnd(date: string, unit: "week" | "month"): string {
  const day = DateTime.fromISO(date);
  return day.minus({ [unit]: 1 }).endOf(unit).toISODate()!;;
}
