import { DateTime, Interval } from 'luxon'
import * as React from 'react'
import { useLocation } from 'react-router'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { TypeContext, AutoLine, EntityLine, DateTimeLine, EnumLine, OptionItem, EntityCombo } from '@framework/Lines'
import { useAPI, useForceUpdate } from '@framework/Hooks'
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization'
import { getMixin, getToString, is, isLite, JavascriptMessage, Lite, liteKey, parseLite, SearchMessage, toLite } from '@framework/Signum.Entities'
import { GraphExplorer, toNumberFormat } from '@framework/Reflection'
import { Navigator } from '@framework/Navigator'
import { Finder } from '@framework/Finder'
import { classes, Dic, softCast } from '@framework/Globals'
import { EntityLink } from '@framework/Search'
import * as AppContext from '@framework/AppContext'
import { QueryString } from '@framework/QueryString'
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient'
import "./Planning.css"
import { SmallProfilePhoto } from '@extensions/Signum.Authorization/Templates/ProfilePhoto'
import { HolidayCalendarEntity } from '@extensions/Signum.Scheduler/Signum.Scheduler'
import { LabelEntity, LabelKind } from '../../Meros.Tasks/Meros.Tasks'
import { ProjectEntity, PlanningGroupEntity, UserProjectMixin, OrganizationalUnitEntity } from '../../Meros.Project/Meros.Project'
import { UserWorkLogMixin } from '../../Meros.WorkLogs/Meros.WorkLogs'
import { getUserInitials } from '@extensions/Signum.Authorization/Templates/UserCircle'
import { AccessibleRow, AccessibleTable } from '../../../Framework/Signum/React/Basics/AccessibleTable'
import { LinkButton } from '../../../Framework/Signum/React/Basics/LinkButton'
import { DayPlanEntity, ResourcePlanMessage, ResourcePlanViewType, UserWorkLoadModel } from './Meros.PlanningWork.DayPlan'

interface PlanPack {
  dictionary: {
    [date: string]: { [user: string]: DayPlanEntity }
  }
}

export default function WorkLoadPage(): React.JSX.Element {
  const forceUpdate = useForceUpdate();

  const location = useLocation();

  var model = React.useMemo(() => {
    var m = getModelFromSearch(location.search);
    return m; 
  }, []);

  var ctx = TypeContext.root(model).subCtx({ formGroupStyle: 'Basic' });

  React.useEffect(() => {
    var sm = getModelFromSearch(location.search);
    if (
      model.startDate != sm.startDate ||
      model.endDate != sm.endDate ||
      model.viewType != sm.viewType ||
      !is(model.userOrGroup, sm.userOrGroup))
      AppContext.navigate("/WorkLoad?" + getSearchFromModel(model), { replace: true });
  }, [model.startDate, model.endDate, model.viewType, model.userOrGroup]);

  const [group, reloadGroup] = Navigator.useFetchInStateWithReload(PlanningGroupEntity.isLite(model.userOrGroup) ? model.userOrGroup : null);

  var users = useAPI(() => {

    var userLites = model.userOrGroup == null ? [] :
      UserEntity.isLite(model.userOrGroup) ? [model.userOrGroup] :
        group ? group.users.map(a => a.element) : []; 

    return getUsers(userLites, model.organizationalUnit);

  }, [model.userOrGroup, group, model.organizationalUnit]);

  const holidays = useAPI(() => getHolidays(model), [model.startDate, model.endDate]);

  const sprintInfos = useAPI(() => getProjectSprintInfo(model.userOrGroup as Lite<UserEntity> | Lite<PlanningGroupEntity> | null, group), [model.userOrGroup, group]);

  const dayPlans = useAPI<PlanPack | null>((signal, oldData) => Finder.fetchEntities({
    queryName: DayPlanEntity,
    filterOptions: [
      { token: DayPlanEntity.token(dp => dp.date), operation: 'GreaterThanOrEqual', value: model.startDate },
      { token: DayPlanEntity.token(dp => dp.date), operation: 'LessThanOrEqual', value: model.endDate },
      model.organizationalUnit ? { token: DayPlanEntity.token(dp => dp.user).mixin(UserProjectMixin).append(u => u.organizationalUnit), value: model.organizationalUnit } : undefined
    ]
  }).then(array => {
    var result: PlanPack = {
      dictionary: array.groupBy(p => p.date).toObject(gr => gr.key, gr => gr.elements.toObject(a => liteKey(a.user)))
      };

      if (oldData != null ) {
        allDays(model.startDate, model.endDate).forEach(d => {
          var previousData = Dic.getValues(oldData.dictionary[d]).notNull()
            .filter(dp => GraphExplorer.hasChanges(dp))
            .toObject(a => liteKey(a.user));

          if (previousData)
            result.dictionary[d] = { ...result.dictionary[d], ...previousData };
        })
      }
      return result;
    }), [model.startDate, model.endDate], { avoidReset: true });

  const currentSprints = ResourcePlanViewType.isDefined(model.viewType) ? null :
    (sprintInfos?.singleOrNull(g => (liteKey(g.project) + "\\" + g.level) == model.viewType)?.sprints ?? []);

  const canIncreaseRangeEnd = ResourcePlanViewType.isDefined(model.viewType) ? true :
    currentSprints!.some(s => s.sprintEnd > model.endDate || s.sprintStart >= model.endDate);

  const canDecreaseRangeEnd = ResourcePlanViewType.isDefined(model.viewType) ?
      Interval.fromDateTimes(DateTime.fromISO(model.startDate), DateTime.fromISO(model.endDate))
      .length(model.viewType == 'Daily' ? 'day' : model.viewType == 'Weekly' ? 'week' : 'month') > 1 :
    (currentSprints!.filter(s => s.sprintStart < model.endDate && s.sprintEnd > model.startDate).length > 1 ||
      !currentSprints!.some(s => s.sprintStart <= model.endDate && s.sprintEnd >= model.endDate));

  const canIncreaseRangeStart = ResourcePlanViewType.isDefined(model.viewType) ? true :
      currentSprints!.some(s => s.sprintStart < model.startDate || s.sprintEnd <= model.startDate);

  const canDecreaseRangeStart = ResourcePlanViewType.isDefined(model.viewType) ?
    Interval.fromDateTimes(DateTime.fromISO(model.startDate), DateTime.fromISO(model.endDate))
      .length(model.viewType == 'Daily' ? 'day' : model.viewType == 'Weekly' ? 'week' : 'month') > 1 :
    (currentSprints!.filter(s => s.sprintStart < model.endDate && s.sprintEnd > model.startDate).length > 1 ||
      !currentSprints!.some(s => s.sprintStart <= model.startDate && s.sprintEnd >= model.startDate));

  function handleNextStartDate() {
    var day = DateTime.fromISO(ctx.value.startDate);
    var newValue: string;
    switch (ctx.value.viewType) {
      case 'Daily':
        newValue = day.plus({ day: 1 }).toISODate()!;
        break;
      case 'Weekly':
        newValue = day.plus({ week: 1 }).startOf('week').toISODate()!;
        break;
      case 'Monthly':
        newValue = day.plus({ month: 1 }).startOf('month').toISODate()!;
        break;
      default:
        newValue = !currentSprints!.some(s => s.sprintStart <= model.startDate && s.sprintEnd >= model.startDate) ? // model.start is before first sprint in range
          currentSprints!.first(s => s.sprintStart < model.endDate && s.sprintEnd > model.startDate).sprintStart : 
          currentSprints!.filter(s => s.sprintStart < model.endDate && s.sprintEnd > model.startDate)[1].sprintStart;
        break;
    }
    ctx.value.startDate = newValue;
    forceUpdate();
  }  

  function handlePreviousStartDate() {
    var day = DateTime.fromISO(ctx.value.startDate);
    var newValue : string;
    switch (ctx.value.viewType) {
      case 'Daily':      
        newValue = day.minus({ day: 1 }).toISODate()!;
        break;
      case 'Weekly':
        newValue = day.equals(day.startOf('week').startOf('day')) ? day.minus({ week: 1 }).toISODate()! : day.startOf('week').toISODate()!;
        break;
      case 'Monthly':
        newValue = day.equals(day.startOf('month').startOf('day')) ? day.minus({ month: 1 }).toISODate()! : day.startOf('month').toISODate()!;
        break;
      default:
        newValue = currentSprints!.filter(s => s.sprintStart < model.startDate).last().sprintStart;
        break;
    }

    ctx.value.startDate = newValue;
    forceUpdate();    
  }

  function handleNextEndDate() {
    var day = DateTime.fromISO(ctx.value.endDate);
    var newValue = ctx.value.endDate;
    switch (ctx.value.viewType) {
      case 'Daily':
        newValue = day.plus({ day: 1 }).toISODate()!;
        break;
      case 'Weekly':
        newValue = day.equals(day.endOf('week').startOf('day')) ? day.plus({ week: 1 }).toISODate()! : day.endOf('week').toISODate()!;
        break;
      case 'Monthly':
        newValue = day.equals(day.endOf('month').startOf('day')) ? day.startOf("month").plus({ month: 1 }).endOf("month").toISODate()! : day.endOf('month').toISODate()!;
        break;
      default:
        newValue = currentSprints!.filter(s => s.sprintEnd > model.endDate).first().sprintEnd;
        break;
    }

    ctx.value.endDate = newValue;
    forceUpdate();    
  }

  function handlePreviousEndDate() {
    var day = DateTime.fromISO(ctx.value.endDate);
    var newValue: string;
    switch (ctx.value.viewType) {
      case 'Daily':
        newValue = day.minus({ day: 1 }).toISODate()!;
        break;
      case 'Weekly':
        newValue = day.minus({ week: 1 }).endOf('week').toISODate()!;
        break;
      case 'Monthly':
        newValue = day.minus({ month: 1 }).endOf('month').toISODate()!;
        break;
      default:

        const overlappingSprints = currentSprints!
          .filter(s => s.sprintStart < model.endDate && s.sprintEnd > model.startDate);

        if (!currentSprints!.some(s => s.sprintStart <= model.endDate && s.sprintEnd >= model.endDate)) {
          newValue = overlappingSprints.last(s => s.sprintEnd < model.endDate)?.sprintEnd!;
        } else {
          const count = overlappingSprints.length;
          newValue = count >= 2 ? overlappingSprints[count - 2].sprintEnd : overlappingSprints[0].sprintEnd;
        }
        break;
    }

    ctx.value.endDate = newValue;
    forceUpdate();    
  }

  function arrowStyle(isEnabled: boolean): React.CSSProperties {
    return {
      marginLeft: "5px",
      marginRight: "5px",
      marginBottom: "5px",
      color: "var(--bs-tertiary-color)",
      fontSize: "1.5em",
      opacity: isEnabled ? undefined : 0.2,
      pointerEvents: isEnabled ? undefined : "none"
    }
  }

  if (users === undefined || holidays === undefined)
    return <div>{JavascriptMessage.loading.niceToString()}</div>;

  return (
    <div>
      <h3 className="my-2 display-6"><span>{ResourcePlanMessage.WorkLoads.niceToString()}</span></h3>
      <div className="row ">
        <div className="col-sm-2">
          <EntityLine ctx={ctx.subCtx(m => m.userOrGroup)} readOnly={!PlanningGroupEntity.tryTypeInfo()} onChange={reloadGroup} />
        </div>
        <div className="col-sm-2">
          <EntityCombo ctx={ctx.subCtx(m => m.organizationalUnit)} onChange={forceUpdate} />
        </div>
        <div className="col-sm-2">
          <EnumLine ctx={ctx.subCtx(m => m.viewType)} onChange={(val) => {
            try {
              window.localStorage.setItem("PlanningViewType", ResourcePlanViewType.isDefined(val.newValue) ? val.newValue : "Monthly");
            } catch (e) { }

            forceUpdate();
          }} optionItems={[
            ...ResourcePlanViewType.values().map(v => softCast<OptionItem>({ value: v, label: ResourcePlanViewType.niceToString(v) })),
            ...sprintInfos?.map(v => softCast<OptionItem>({
              value: liteKey(v.project) + "\\" + v.level,
              label: "Sprints from " + getToString(v.project) + " level: " + v.level
            })) ?? [] 
          ]} />
        </div>
        <div className="col-sm-2">
        </div>
        <div className="col-sm-2">
          <div className="d-flex align-items-end">
            <LinkButton className="me-1" title={ResourcePlanMessage.Previous.niceToString()} onClick={e => { handlePreviousStartDate(); }} style={arrowStyle(canIncreaseRangeStart)}>
              <FontAwesomeIcon aria-hidden={true} icon="circle-arrow-left" />
            </LinkButton>

            <DateTimeLine ctx={ctx.subCtx(m => m.startDate)} calendarAlignEnd onChange={forceUpdate} />
            <LinkButton title={ResourcePlanMessage.Next.niceToString()} onClick={e => { handleNextStartDate(); }} style={arrowStyle(canDecreaseRangeStart)}>
              <FontAwesomeIcon aria-hidden={true} icon="circle-arrow-right" />
            </LinkButton>
          </div>
        </div>
        <div className="col-sm-2">
          <div className="d-flex align-items-end">
            <LinkButton className="me-1" title={ResourcePlanMessage.Previous.niceToString()} onClick={e => { handlePreviousEndDate(); }} style={arrowStyle(canDecreaseRangeEnd)}>
              <FontAwesomeIcon aria-hidden={true} icon="circle-arrow-left" />
            </LinkButton>
            <DateTimeLine ctx={ctx.subCtx(m => m.endDate)} calendarAlignEnd onChange={forceUpdate} />
            <LinkButton title={ResourcePlanMessage.Next.niceToString()} onClick={e => { handleNextEndDate(); }} style={arrowStyle(canIncreaseRangeEnd)}>
              <FontAwesomeIcon aria-hidden={true} icon="circle-arrow-right" />
            </LinkButton>
          </div>
        </div>
      </div>
      <div className="row align-items-end">
        <div className="col-sm-2">
          <button type="button" className="btn btn-sm btn-primary" onClick={forceUpdate}>{SearchMessage.Refresh.niceToString()}</button>
        </div>
        
      </div>
      {dayPlans && <WorkLoad
        model={model}
        dayPlans={dayPlans!.dictionary}
        users={users}
        group={group}
        currentSprints={currentSprints}
        holidays={holidays}
      />}
    </div>
  );
}

interface PlanRange {
  sprint?: Lite<LabelEntity> | string;
  start: string;
  end: string;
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
  dayPlans: { [date: string]: { [user: string]: DayPlanEntity } },
  users: UserInfo[],
  currentSprints: SprintInfo[] | null;
  group: PlanningGroupEntity | null | undefined,
  holidays: string[]
}) {

  const viewType = p.model.viewType;

  const days = allDays(p.model.startDate, p.model.endDate);

  const ranges = days
    .groupBy(a => {
      if (ResourcePlanViewType.isDefined(viewType))
        return DateTime.fromISO(a).startOf(viewType == 'Daily' ? 'day' : viewType == 'Weekly' ? 'week' : 'month').toISODate()!;

      var result = p.currentSprints?.singleOrNull(s => s.sprintStart <= a && a <= s.sprintEnd);
      if (result != null)
        return result.label;

      var index = p.currentSprints?.findIndex(s => a < s.sprintStart);

      return index == -1 ? p.currentSprints!.length : index;

    }, s => isLite(s) ? s.id!.toString() : s!.toString())
    .map(gr => {
      var isWeekend = gr.elements.every(d => DateTime.fromISO(d).weekday >= 6);

      var workingDaysCount = isWeekend ? gr.elements.length :
        gr.elements.filter(d => DateTime.fromISO(d).weekday <= 5 && !p.holidays.contains(d)).length;


      return softCast<PlanRange>({
        sprint: isLite(gr.key) ? gr.key : typeof gr.key == "number" ? "No Sprint" : undefined,
        days: gr.elements,
        end: gr.elements.last(),
        start: gr.elements.first(),
        workingDays: workingDaysCount,
      });
    });

  var format = toNumberFormat("P0");

  function getRangePlans(range: PlanRange) {
    return range.days.map(d => p.dayPlans[d]).notNull().flatMap(dic => Object.values(dic));
  }

  function RenderPlannedPercent() {
    return (
      <>
        {p.users.orderBy(ui => getToString(ui.user)).map(ui => <AccessibleRow key={ui.user.id} >
          <td className="ps-5">
            <LinkButton className="d-flex align-items-center"
              title={undefined}
              onClick={e => {
              var model = p.model;
              model.userOrGroup = ui.user;
              AppContext.navigate("/ResourcePlanning?" + getSearchFromModel(model));
            }
            }> <SmallProfilePhoto user={ui.user} className="me-2" /> {getToString(ui.user)}</LinkButton>
          </td>
          {ranges.map(range => {
            var plans = getRangePlans(range).map(dp => clearAsNull(dp)).notNull().filter(dp => is(dp.user, ui.user) && !p.holidays.contains(dp.date));
            var percent = 0;
            if (plans.length > 0) {
              var available = range.workingDays * (ui.contract > 0 ? ui.contract : 8);
              var planned = plans.sum(p => p.availableTime - p.remainingTime);
              percent = planned / available;
            }
            return (
              <td key={range.start} className="align-middle text-end" style={{ padding: "2px" }}>
                <div className="px-1"
                  style={{
                    backgroundColor: percent <= 0.9 ? "var(--bs-success)" : percent < 1.2 ? "var(--bs-warning)" : "var(--bs-danger)",
                    border: "1px solid var(--bs-border-color)"
                  }}>
                  <small>{format.format(percent)}</small>
                </div>
              </td>);
          })}
        </AccessibleRow>)}
      </>
    );
  }

  return (
    <div className={classes("mt-3")} style={{ maxHeight: '75vh', overflow: 'auto' }} >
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
                var caption =
                  viewType == ResourcePlanViewType.value('Daily') ? DateTime.fromISO(range.start).toFormat("EEE dd") :
                    viewType == ResourcePlanViewType.value('Weekly') ? `${DateTime.fromISO(range.start).toFormat("EEE dd")} - ${DateTime.fromISO(range.end).toFormat("EEE dd")}` :
                      viewType == ResourcePlanViewType.value('Monthly') ? `${DateTime.fromISO(range.start).toFormat("EEE dd")} - ${DateTime.fromISO(range.end).toFormat("EEE dd MMMM")}` :
                        `${DateTime.fromISO(range.start).toFormat("EEE dd MMMM")}\n${DateTime.fromISO(range.end).toFormat("EEE dd MMMM")}`;

                var isWeekend = viewType == "Daily" && DateTime.fromISO(range.start).weekday >= 6;
                var isModified = getRangePlans(range).some(d => GraphExplorer.hasChanges(d));

                return (
                  <th key={range.start} className={classes(isWeekend && "bg-light", isModified && "text-warning")}
                    style={{ maxWidth: '150px!important' }} scope="col">

                    {range.sprint && <>
                      {isLite(range.sprint) ? <EntityLink lite={range.sprint}>{getToString(range.sprint)!.etc(25)}</EntityLink> : <span className="text-muted">{range.sprint}</span>}
                      <br />
                    </>}
                    <span style={{ whiteSpace: "pre" }}>{caption}</span>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            <RenderPlannedPercent />
          </tbody>
        </AccessibleTable>}
    </div>
  );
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

async function getProjectSprintInfo(userOrGroup: Lite<UserEntity> | Lite<PlanningGroupEntity> | null, group: PlanningGroupEntity | null | undefined): Promise<ProjectSprintInfo[] | null> {

  if (userOrGroup == null)
    return null;


  if (PlanningGroupEntity.isLite(userOrGroup) && group == null)
    return null;

  var labels = await Finder.getResultTableTyped(
    {
      queryName: LabelEntity,
      filterOptions: [
        UserEntity.isLite(userOrGroup) ?
          { token: LabelEntity.token(a => a.domain).expression<UserEntity[]>("InvolvedUsers").any(), value: userOrGroup } :
          { token: LabelEntity.token(a => a.domain), operation: 'IsIn', value: group?.projects.map(p => p.element) ?? [] },
        { token: LabelEntity.token(a => a.entity.type?.kind), value: LabelKind.value("Iteration") },
        { token: LabelEntity.token(a => a.entity.sprintStart), operation: "DistinctTo", value: null },
        { token: LabelEntity.token(a => a.entity.sprintEnd), operation: "DistinctTo", value: null },
      ]
    },
    {
      project: LabelEntity.token(a => a.entity.domain),
      sprintStart: LabelEntity.token(a => a.entity.sprintStart),
      sprintEnd: LabelEntity.token(a => a.entity.sprintEnd),
      label: LabelEntity.token(a => a.entity),
    });

  return labels.groupBy(a => ({
    proj: a.project,
    level: (getToString(a.label).match(/\\/g) || []).length
  }), p => p.proj.id!.toString() + "\\" + p.level )
    .map(gr => softCast<ProjectSprintInfo>({
      project: gr.key.proj as Lite<ProjectEntity>,
      level: gr.key.level,
      sprints: gr.elements.map(r => softCast<SprintInfo>({
        sprintStart: r.sprintStart!,
        sprintEnd: r.sprintEnd!,
        label: r.label
      }))
        .orderBy(a => a.sprintStart)
    }));
}

function clearAsNull(p: DayPlanEntity | undefined | null): DayPlanEntity | undefined | null {
  if (p == null)
    return null;
  if (p.availableTime == 0 && p.projectPlans.length == 0)
    return null;

  return p;
}


function getModelFromSearch(search: string): UserWorkLoadModel {

  var p = QueryString.parse(search);

  var viewType = window.localStorage.getItem("PlanningViewType");

  var model = UserWorkLoadModel.New({
    startDate: p.startDate ?? DateTime.now().startOf("month").plus({ month: -1 }).toISODate()!,
    endDate: p.endDate ?? DateTime.now().endOf("month").toISODate()!,
    viewType: p.viewType as ResourcePlanViewType ?? (viewType || "Monthly"),
    organizationalUnit: getMixin(AuthClient.currentUser(), UserProjectMixin).organizationalUnit,
    userOrGroup: p.userOrGroup ? parseLite(p.userOrGroup) : PlanningGroupEntity.tryTypeInfo() == null ? toLite(AuthClient.currentUser()) : undefined,
  });
  
  return model;
}

function getSearchFromModel(model: UserWorkLoadModel): string {
  return QueryString.stringify({
    startDate: model.startDate,
    endDate: model.endDate,
    userOrGroup: model.userOrGroup && liteKey(model.userOrGroup),
    viewType: model.viewType,
  });
}

interface UserInfo {
  user: Lite<UserEntity>;
  contract: number;
}

async function getUsers(users: Lite<UserEntity>[], ou: OrganizationalUnitEntity | null): Promise<UserInfo[]> {
  var rows = Finder.getResultTable({
    queryName: UserEntity,
    filterOptions: [
      { token: UserEntity.token(a => a.state), operation: 'DistinctTo', value: 'Deactivated' },
      ou ? { token: UserEntity.token(u => u.entity).mixin(UserProjectMixin).append(u => u.organizationalUnit), value: ou } : undefined,
      users.length ? {
        token: UserEntity.token(a => a.entity),
        operation: 'IsIn',
        value: [...users]
      } : undefined,
    ],
    columnOptionsMode: "ReplaceAll",
    columnOptions: [
      { token: UserEntity.token(a => a.entity).mixin(UserWorkLogMixin).append(u => u.contract?.entity?.averageWorkDay) },
    ],
  });
  var result = (await rows).rows.map(r => softCast<UserInfo>({ user: r.entity! as Lite<UserEntity>, contract: r.columns[0] as number }));
  return result;
}

async function getHolidays(model: UserWorkLoadModel): Promise<string[]> {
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
  return result;
}
