import { DateTime, Interval } from 'luxon'
import * as React from 'react'
import { useLocation } from 'react-router'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { TypeContext, AutoLine, EntityLine, EnumLine, OptionItem, CheckboxLine, DateTimeLine } from '@framework/Lines'
import { useAPI, useAPIWithReload, useForceUpdate, useVersion } from '@framework/Hooks'
import {
  DayPlanEntity, ProjectPlanEmbedded, ResourcePlanModel, ResourcePlanMessage,
  ResourcePlanValueType, ResourcePlanViewType, ResourcePlanRequest, DefaultWeeklyProjectPlanEntity, DefaultWeeklyProjectPlanOperation
} from '../Meros.Planning'
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization'
import { Entity, getToString, is, isLite, Lite, liteKey, newMListElement, parseLite, toLite } from '@framework/Signum.Entities'
import { GraphExplorer, toNumberFormat } from '@framework/Reflection'
import { Navigator } from '@framework/Navigator'
import { Operations } from '@framework/Operations'
import { Finder } from '@framework/Finder'
import { classes, Dic, softCast } from '@framework/Globals'
import MessageModal from '@framework/Modals/MessageModal'
import SelectorModal from '@framework/SelectorModal'
import { EntityLink, SearchValue } from '@framework/Search'
import * as AppContext from '@framework/AppContext'
import { QueryString } from '@framework/QueryString'
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient'
import { Color, Gradient } from '@framework/Basics/Color'
import "./Planning.css"
import { AutoFocus } from '@framework/Components/AutoFocus'
import { SmallProfilePhoto } from '@extensions/Signum.Authorization/Templates/ProfilePhoto'
import { PlanningClient } from '../PlanningClient'
import { LabelEntity, LabelKind, LabelState } from '../../Meros.Tasks/Meros.Tasks'
import { ProjectEntity, ProjectState, ProjectMemberEntity, ProjectMemberOperation, RemoveProjectFromUser, ProjectMessage, PlanningGroupEntity, PlanningGroupOperation } from '../../Meros.Project/Meros.Project'
import { OrderPositionEntity, OrderPositionType } from '../../Meros.Project/Orders/Meros.Project.Orders'
import { UserWorkLogMixin, WorkLogEntity } from '../../Meros.WorkLogs/Meros.WorkLogs'
import { billableLeftColor } from '../../Meros.WorkLogs/Templates/WorkLog'
import { NumberBox, isDecimalKey } from '@framework/Lines/NumberLine'
import ProjectMember from '../../Meros.Project/Templates/ProjectMember'

interface PlanPack {
  lastVersion: string;
  userOrGroup: Lite<Entity>;
  dictionary: {
    [date: string]: { [user: string]: DayPlanEntity }
  }
}

export default function ResourcePlanningPage(): React.JSX.Element {
  const forceUpdate = useForceUpdate();
  const location = useLocation();
  var model = React.useMemo(() => {
    var m = getModelFromSearch(location.search);
    return m;
  }, []);

  const [showFilter, setShowFilter] = React.useState(true);

  Navigator.useFillToString(model.userOrGroup);

  var ctx = TypeContext.root(model).subCtx({ formGroupStyle: 'Basic' });

  const canSeeOrders = React.useMemo(() => Navigator.isViewable(OrderPositionEntity), []);

  React.useEffect(() => {
    var sm = getModelFromSearch(location.search);
    if (
      model.startDate != sm.startDate ||
      model.endDate != sm.endDate ||
      model.viewType != sm.viewType ||
      model.showWorkLog != sm.showWorkLog ||
      model.showForecast != sm.showForecast ||
      !is(model.userOrGroup, sm.userOrGroup) ||
      model.valueType != sm.valueType)
      AppContext.navigate("/ResourcePlanning?" + getSearchFromModel(model), { replace: true });
  }, [model.startDate, model.endDate, model.viewType, model.valueType, model.showWorkLog, model.showForecast, model.userOrGroup]);

  const [lastVersion, setLastVersion] = React.useState(DateTime.now().toISO()!);

  const [group, reloadGroup] = Navigator.useFetchInStateWithReload(PlanningGroupEntity.isLite(model.userOrGroup) ? model.userOrGroup : null);

  const members = useAPI(() => !ProjectEntity.isLite(model.userOrGroup) ? Promise.resolve(null) : Finder.fetchEntities({
    queryName: ProjectMemberEntity, filterOptions: [
      { token: ProjectMemberEntity.token(pm => pm.project), value: model.userOrGroup },
      { token: ProjectMemberEntity.token(pm => pm.entity.deleted), operation: 'DistinctTo', value: true },
      { token: ProjectMemberEntity.token(pm => pm.entity.onlyForAccess), operation: 'DistinctTo', value: true },
    ]
  }), [model.userOrGroup], { avoidReset: true });

  const users: Lite<UserEntity>[] = model.userOrGroup == null ? [] :
    UserEntity.isLite(model.userOrGroup) ? [model.userOrGroup] :
      group ? group.users.map(a => a.element).orderBy(u => getToString(u)) : members ? members.map(pm => pm.user) : [];

  const sprintInfos = useAPI(() => getProjectSprintInfo(model.userOrGroup as Lite<UserEntity> | Lite<PlanningGroupEntity> | Lite<ProjectEntity> | null, group), [model.userOrGroup, group]);

  var contracts = useAPI(() => users == null ? Promise.resolve(null) : getContracts(users), [model.userOrGroup]);

  const dayPlans = useAPI<PlanPack | null>((signal, oldData) => model.userOrGroup == null ? Promise.resolve(null) :
    PlanningClient.API.usersPlans(ResourcePlanRequest.New({ userOrGroup: model.userOrGroup, startDate: model.startDate, endDate: model.endDate, valueType: model.valueType })).then(array => {
      var result: PlanPack = {
        lastVersion: lastVersion,
        userOrGroup: model.userOrGroup!,
        dictionary: array.groupBy(p => p.date).toObject(gr => gr.key, gr => gr.elements.toObject(a => liteKey(a.user)))
      };

      if (oldData != null && is(result.userOrGroup, model.userOrGroup) && lastVersion == oldData.lastVersion) {
        allDays(model.startDate, model.endDate).forEach(d => {
          var previousData = Dic.getValues(oldData.dictionary[d]).notNull()
            .filter(dp => GraphExplorer.hasChanges(dp))
            .toObject(a => liteKey(a.user));

          if (previousData)
            result.dictionary[d] = { ...result.dictionary[d], ...previousData };
        })
      }
      return result;
    }), [model.userOrGroup, model.startDate, model.endDate, lastVersion], { avoidReset: true });

  function handleSavePlan() {

    var plans = Object.values(dayPlans!.dictionary).flatMap(dic => Object.values(dic));

    PlanningClient.API.savePlans({
      model: ResourcePlanRequest.New({ userOrGroup: model.userOrGroup, startDate: model.startDate, endDate: model.endDate, valueType: model.valueType }),
      plans: plans.filter(a => clearAsNull(a)).notNull()
    })
      .then(() => setLastVersion(DateTime.now().toISO()!));
  }

  function handleExportPlanToExcel() {

    var plans = Object.values(dayPlans!.dictionary).flatMap(dic => Object.values(dic));

    PlanningClient.API.exportPlansToExcel({
      model: ResourcePlanRequest.New({ userOrGroup: model.userOrGroup, startDate: model.startDate, endDate: model.endDate, valueType: model.valueType }),
      plans: plans.filter(a => clearAsNull(a)).notNull()
    });
  }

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
    var oldValue = ctx.value.startDate;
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

    confirmMakeChanges(oldValue, newValue).then(r => {
      if (r)
        ctx.value.startDate = newValue;
      forceUpdate();
    });
  }

  function handlePreviousStartDate() {
    var day = DateTime.fromISO(ctx.value.startDate);
    var oldValue = ctx.value.startDate;
    var newValue: string;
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

    confirmMakeChanges(oldValue, newValue).then(r => {
      if (r)
        ctx.value.startDate = newValue;
      forceUpdate();
    });
  }

  function handleNextEndDate() {
    var day = DateTime.fromISO(ctx.value.endDate);
    var oldValue = ctx.value.endDate;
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

    confirmMakeChanges(newValue, oldValue).then(r => {
      if (r)
        ctx.value.endDate = newValue;
      forceUpdate();
    });
  }

  function handlePreviousEndDate() {
    var day = DateTime.fromISO(ctx.value.endDate);
    var oldValue = ctx.value.endDate;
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
        newValue = !currentSprints!.some(s => s.sprintStart <= model.endDate && s.sprintEnd >= model.endDate) ? // model.end is after last sprint in range
          currentSprints!.last(s => s.sprintEnd < model.endDate && s.sprintEnd > model.startDate).sprintEnd :
          currentSprints!.filter(s => s.sprintStart < model.endDate && s.sprintEnd > model.startDate).at(-2)!.sprintEnd;
        break;
    }

    confirmMakeChanges(newValue, oldValue).then(r => {
      if (r)
        ctx.value.endDate = newValue;
      forceUpdate();
    });
  }

  async function confirmMakeChanges(startDate: string, endDate: string): Promise<boolean> {
    if (dayPlans != null) {

      if (allDays(startDate, endDate).map(a => /*clearAsNull*/ dayPlans.dictionary[a]).notNull().flatMap(a => Object.values(a)).notNull().some(dp => GraphExplorer.hasChanges(dp))) {
        const ans = await MessageModal.show({
          style: "warning",
          title: ResourcePlanMessage.UnsavedPlans.niceToString(),
          message: <div>
            <p>{ResourcePlanMessage.ThereAreSomeUnsavedPlansContinueAnyway.niceToString()}</p>
          </div>,
          buttonContent: b => b == "yes" ? <span><FontAwesomeIcon icon={"arrow-rotate-left"} />&nbsp;{ResourcePlanMessage.LoseChangesAndContinue.niceToString()}</span> : undefined,
          buttons: "yes_cancel",
        });

        return ans == "yes";
      }
    }

    return true;
  }

  function arrowStyle(isEnabled: boolean): React.CSSProperties {
    return {
      marginLeft: "5px",
      marginRight: "5px",
      marginBottom: "5px",
      color: "#d5dbe1",
      fontSize: "1.5em",
      opacity: isEnabled ? undefined : 0.2,
      pointerEvents: isEnabled ? undefined : "none"
    }
  }

  return (
    <div>
      {showFilter && <h3 className="my-2" style={{ color: "#373a3c" }}>{ResourcePlanMessage.ResourcePlanning.niceToString()}</h3>}
      {showFilter && <div className="row ">
        <div className="col-sm-2">
          <AutoFocus>
            <EntityLine
              ctx={ctx.subCtx(m => m.userOrGroup)} readOnly={!PlanningGroupEntity.tryTypeInfo()}
              onChange={e => {
                confirmMakeChanges(ctx.value.startDate, ctx.value.endDate).then(r => {
                  if (!r)
                    ctx.value.userOrGroup = e.oldValue;

                  forceUpdate();
                })
              }}
            />
          </AutoFocus>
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
          <AutoLine ctx={ctx.subCtx(m => m.valueType)} onChange={(val) => {
            try {
              window.localStorage.setItem("PlanningValueType", val.newValue);
            } catch (e) { }

            forceUpdate();
          }} />
        </div>
        <div className="col-sm-2">
          <CheckboxLine ctx={ctx.subCtx(m => m.showForecast)}
            onChange={(val) => {
              try {
                window.localStorage.setItem("PlanningShowForecast", val.newValue);
              } catch (e) { }

              forceUpdate();
            }}
            inlineCheckbox="block"
            formGroupStyle={'BasicDown'}
            formGroupHtmlAttributes={{ style: { marginTop: '21px' } }}
          />
          <CheckboxLine ctx={ctx.subCtx(m => m.showWorkLog)}
            onChange={(val) => {
              try {
                window.localStorage.setItem("PlanningShowWorkLog", val.newValue);
              } catch (e) { }

              forceUpdate();
            }}
            inlineCheckbox="block"
            formGroupStyle={'BasicDown'}
            helpText={ctx.value.showWorkLog && Navigator.isViewable(OrderPositionEntity) && <div className="ms-3">
              <CheckboxLine ctx={ctx.subCtx(m => m.showBillable)} inlineCheckbox={true} onChange={forceUpdate} />
            </div>}
          />
        </div>
        <div className="col-sm-2">
          <div className="d-flex align-items-end">
            <a className="me-1" href="#" onClick={e => { e.preventDefault(); handlePreviousStartDate(); }} style={arrowStyle(canIncreaseRangeStart)}>
              <FontAwesomeIcon icon="circle-arrow-left" />
            </a>

            <DateTimeLine ctx={ctx.subCtx(m => m.startDate)} calendarAlignEnd onChange={e => {
              confirmMakeChanges(e.oldValue, e.newValue).then(r => {
                if (!r)
                  ctx.value.startDate = e.oldValue;
                forceUpdate();
              })
            }} />
            <a href="#" onClick={e => { e.preventDefault(); handleNextStartDate(); }} style={arrowStyle(canDecreaseRangeStart)}>
              <FontAwesomeIcon icon="circle-arrow-right" />
            </a>
          </div>
        </div>
        <div className="col-sm-2">
          <div className="d-flex align-items-end">
            <a className="me-1" href="#" onClick={e => { e.preventDefault(); handlePreviousEndDate(); }} style={arrowStyle(canDecreaseRangeEnd)}>
              <FontAwesomeIcon icon="circle-arrow-left" />
            </a>
            <DateTimeLine ctx={ctx.subCtx(m => m.endDate)} calendarAlignEnd onChange={e => {
              confirmMakeChanges(e.newValue, e.oldValue).then(r => {
                if (!r)
                  ctx.value.endDate = e.oldValue;
                forceUpdate();
              })
            }} />
            <a href="#" onClick={e => { e.preventDefault(); handleNextEndDate(); }} style={arrowStyle(canIncreaseRangeEnd)}>
              <FontAwesomeIcon icon="circle-arrow-right" />
            </a>
          </div>
        </div>
      </div>}
      {dayPlans && <div className="my-2">
        <button className="btn btn-primary me-2" onClick={handleSavePlan}> {ResourcePlanMessage.SavePlans.niceToString()} </button>
        {canSeeOrders && <div className="d-inline-block"
          title={(model.viewType != "Monthly" || model.valueType == 'TypicalDay') ? ResourcePlanMessage.ExportIsPossibleOnlyWhenViewTypeIsMonthlyAndValueTypeIsNotTypicalDay.niceToString() : undefined}>
          <button className="btn btn-secondary mx-2" onClick={handleExportPlanToExcel} disabled={model.viewType != "Monthly" || model.valueType == 'TypicalDay'} >{ResourcePlanMessage.ExportToExcel.niceToString()} </button>
        </div>}
        <a style={{ float: 'right' }} href="#" onClick={e => { e.preventDefault(); setShowFilter(!showFilter); }} >
          <FontAwesomeIcon icon={showFilter ? "chevron-circle-up" : "chevron-circle-down"} title={showFilter ? ResourcePlanMessage.HideFilter.niceToString() : ResourcePlanMessage.ShowFilter.niceToString()} />
        </a>

      </div>}
      {dayPlans && contracts && <ResourcePlanner
        model={model}
        contracts={contracts!}
        dayPlans={dayPlans!.dictionary}
        showWorkLog={ctx.value.showWorkLog}
        users={users.orderBy(u => getToString(u))}
        group={group}
        currentSprints={currentSprints}
        reloadGroup={reloadGroup}
        showFilter={showFilter}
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
  isFullyAvailable: boolean;
  isWeekend: boolean;
  availableTime: number;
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

function ResourcePlanner(p: {
  model: ResourcePlanModel,
  contracts: { [userKey: string]: number },
  dayPlans: { [date: string]: { [user: string]: DayPlanEntity } },
  showWorkLog: boolean,
  users: Lite<UserEntity>[],
  currentSprints: SprintInfo[] | null;
  group: PlanningGroupEntity | null | undefined,
  reloadGroup: () => void,
  showFilter: boolean;
}) {
  var listHasManyUsers = p.users.length > 1;

  const gradient = new Gradient([
    { value: 0, color: Color.White },
    { value: 1, color: Color.parse("#009ff1") }
  ]);

  const forceUpdate = useForceUpdate();
  const viewType = p.model.viewType;

  const [version, updateVersion] = useVersion();

  const days = allDays(p.model.startDate, p.model.endDate);

  const canSeeOrders = React.useMemo(() => Navigator.isViewable(OrderPositionEntity), []);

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
        gr.elements.filter(d => DateTime.fromISO(d).weekday <= 5).length;
      var availableTimes = gr.elements.map(d => p.dayPlans[d]).notNull().flatMap(dic => Object.values(dic)).sum(p => p.availableTime);
      var isFullyAvailable = gr.elements.filter(d => isWeekend || DateTime.fromISO(d).weekday <= 5)
        .every(d => p.users.every(u => p.dayPlans[d]?.[liteKey(u)]?.availableTime > 0));

      return softCast<PlanRange>({
        sprint: isLite(gr.key) ? gr.key : typeof gr.key == "number" ? "No Sprint" : undefined,
        days: gr.elements,
        end: gr.elements.last(),
        start: gr.elements.first(),
        isWeekend: isWeekend,
        workingDays: workingDaysCount,
        availableTime: availableTimes,
        isFullyAvailable: isFullyAvailable,
      });
    });

  const defaultPlans = useAPI(() => p.model.userOrGroup == null ? Promise.resolve(null) : getDefaultPlans(p.users), [p.model.userOrGroup]);

  const workLogs = useAPI(() => p.showWorkLog == null ? Promise.resolve(null) :
    getWorkLogs(p.users, p.model.startDate, p.model.endDate, Navigator.isViewable(OrderPositionEntity)),
    [p.model.userOrGroup, p.model.startDate, p.model.endDate, version, p.showWorkLog]);

  const projectLabels = useAPI(() => getProjectsAndLabels(p.users, p.group, ProjectEntity.isLite(p.model.userOrGroup) ? p.model.userOrGroup : null), [p.model.userOrGroup, version]);

  const [showDetail, setShowDetail] = React.useState<{ [title: string]: Boolean }>({});

  React.useEffect(() => {
    setShowDetail({});
  }, [p.model.userOrGroup])

  var format = toNumberFormat("0.0");

  var moneyFormat = toNumberFormat("C");


  if (projectLabels == null)
    return null;

  var projects = projectLabels?.map(a => a.project).distinctBy(a => a.id!.toString());


  function handleGetDefault() {
    if (p.contracts) {
      ranges.forEach(range => {
        range.days.forEach(d => {
          if (DateTime.fromISO(d).weekday < 6) {
            var dp = p.dayPlans[d] ??= {};
            p.users.forEach(u => {
              var key = liteKey(u);
              var plan = dp[key];

              var contract = p.contracts[key] ?? 8; // default contract
              if (plan == null) {
                plan = DayPlanEntity.New({
                  availableTime: contract,
                  remainingTime: contract,
                  date: d,
                  user: u,
                });
                dp[key] = plan;
              }
              else if (!plan.availableTime) {
                plan.availableTime = contract;
              }

              if (!plan.isHolidayFromCalendar) {
                projectLabels?.map(pl => {
                  var defPlan = defaultPlans?.filter(dp => is(dp.user, u) && is(dp.project, pl.project) && is(dp.label, pl.label) && dp.time > 0).firstOrNull();
                  if (defPlan != null && !plan.projectPlans.some(pp => is(pl.project, pp.element.project) && is(pl!.label, pp.element.label))) {
                    plan.projectPlans.push(newMListElement(ProjectPlanEmbedded.New({ project: pl.project, label: pl.label, time: defPlan.time / 5 })));
                  }
                });
                plan.remainingTime = plan.availableTime - plan.projectPlans.sum(pp => pp.element.time);
                plan.modified = true;
              }
            });
          }
        })
      });
      forceUpdate();
    }
  }

  function handleChangeAvailableTime(range: PlanRange, rawValue: number, user?: Lite<UserEntity>) {

    var val = toTotalHours(rawValue, user ? 1 : p.users.length, range);

    var newUserList = user ? [user] : [...p.users];

    var maxAvailableTime = newUserList.length * range.workingDays * 12!;
    if (val != null && val > maxAvailableTime)
      val = maxAvailableTime;

    if (val == null || val <= 0) {
      newUserList.forEach(u => range.days.forEach(d => clear(p.dayPlans[d]?.[liteKey(u)])));
    }
    else {
      newUserList.forEach(u => {
        var key = liteKey(u);
        var newDaily = round2(val / (range.workingDays * newUserList.length));
        range.days.forEach(d => {
          var dp = p.dayPlans[d] ??= {};

          if (range.isWeekend || DateTime.fromISO(d).weekday <= 5) {
            dp[key] = dp[key] ?? (dp[key] = DayPlanEntity.New({ user: u, date: d, }));
            dp[key].availableTime = newDaily;
            recalculateRemaining(dp[key]);
          }
          else {
            if (dp[key]) {
              dp[key].availableTime = 0;
              recalculateRemaining(dp[key]);
            }
          }
        });

        range.days.forEach(d => {
          var dp = p.dayPlans[d][key];
          if (dp && dp.remainingTime < 0) {
            range.days.forEach(d2 => {
              if (dp.remainingTime < 0) {
                var dp2 = p.dayPlans[d2][key];
                if (dp2 && dp2.remainingTime > 0) {
                  var inc = Math.min(-dp.remainingTime, dp2.remainingTime);
                  dp.availableTime += inc;
                  recalculateRemaining(dp);
                  dp2.availableTime -= inc;
                  if (dp2.availableTime == 0)
                    clear(dp2);
                  else
                    recalculateRemaining(dp2);
                }
              }
            });
          }
        });
      });
    }
    forceUpdate();
  }

  function handleChangeAbsenceTime(range: PlanRange, rawValue: number, user?: Lite<UserEntity>) {
    var val = toTotalHours(rawValue, user ? 1 : p.users.length, range);

    var newUserList = user ? [user] : [...p.users];

    var rangeHolidayAndOutlookAbsenceTime = getRangePlans(range).map(dp => clearAsNull(dp)).notNull()
      .sum(dp => (dp.isHolidayFromCalendar ? dp.availableTime : 0) + (dp.outlookAbsenceTime ?? 0));
    if (val < rangeHolidayAndOutlookAbsenceTime)
      val = rangeHolidayAndOutlookAbsenceTime;
    var newDaily = round2((val - rangeHolidayAndOutlookAbsenceTime) / (range.workingDays * newUserList.length));

    newUserList.forEach(u => {
      var key = liteKey(u);
      range.days.forEach(d => {
        var dp = p.dayPlans[d]?.[key];
        if (dp) {
          var holidayAndAbsenceTime = dp.isHolidayFromCalendar ? dp.remainingTime : (dp.outlookAbsenceTime ?? 0);
          if (dp.availableTime > 0) {
            dp.otherAbsenceTime = newDaily <= holidayAndAbsenceTime ? 0 : (newDaily - (holidayAndAbsenceTime ?? 0));
            recalculateRemaining(dp);
          }
        }
      });

      range.days.forEach(d => {
        var dp = p.dayPlans[d]?.[key];
        if (dp && dp.remainingTime < 0) {
          range.days.forEach(d2 => {
            if (dp.remainingTime < 0) {
              var dp2 = p.dayPlans[d2]?.[key];
              if (dp2 && dp2.remainingTime > 0) {
                var inc = Math.min(-dp.remainingTime, dp2.remainingTime);
                dp.otherAbsenceTime -= inc;
                recalculateRemaining(dp);
                dp2.otherAbsenceTime += inc;
                recalculateRemaining(dp2);
              }
            }
          });
        }
      });
    });
    forceUpdate();
  }

  function handleChangeUpcomingProjectTime(range: PlanRange, rawValue: number, user?: Lite<UserEntity>) {
    var val = toTotalHours(rawValue, user ? 1 : p.users.length, range);

    var newUserList = user ? [user] : [...p.users];

    var newDaily = round2(val / (range.workingDays * newUserList.length));

    newUserList.forEach(u => {
      var key = liteKey(u);
      range.days.forEach(d => {
        var dp = p.dayPlans[d]?.[key];
        if (dp) {
          if (dp.availableTime > 0) {
            dp.upcomingProjectsTime = newDaily;
            recalculateRemaining(dp);
          }
        }
      });

      range.days.forEach(d => {
        var dp = p.dayPlans[d]?.[key];
        if (dp && dp.remainingTime < 0) {
          range.days.forEach(d2 => {
            if (dp.remainingTime < 0) {
              var dp2 = p.dayPlans[d2]?.[key];
              if (dp2 && dp2.remainingTime > 0) {
                var inc = Math.min(-dp.remainingTime, dp2.remainingTime);
                dp.upcomingProjectsTime -= inc;
                recalculateRemaining(dp);
                dp2.upcomingProjectsTime += inc;
                recalculateRemaining(dp2);
              }
            }
          });
        }
      });
    });
    forceUpdate();
  }

  function check(val: number) {

    if (val != 0 && val < 0.0001) {
      debugger;
    }
  }

  function handleChangeProjectTime(range: PlanRange, project: Lite<ProjectEntity>, rawValue: number, label: Lite<LabelEntity> | null, user?: Lite<UserEntity>) {

    var allUsersRangeValue = toTotalHours(rawValue, user ? 1 : p.users.length, range);

    var newUserList = user ? [user] : [...p.users];
    var userRangeValue = allUsersRangeValue / newUserList.length;

    newUserList.forEach(u => {

      var consumedVal = 0;
      var key = liteKey(u);

      var workingDays = range.days.filter(d => p.dayPlans[d]?.[key]?.availableTime);
      var newDaily = round2((allUsersRangeValue ?? 0) / (workingDays.length * newUserList.length));
      workingDays.forEach((d, i) => {
        var dp = p.dayPlans[d][key];
        var mle = dp.projectPlans.singleOrNull(a => is(a.element.project, project) && is(a.element.label, label));
        var remainedValue = userRangeValue - consumedVal;
        var dayValue = remainedValue > 0 ? Math.min(remainedValue, newDaily) : 0;
        if ((i == workingDays.length - 1) && remainedValue > newDaily)
          dayValue = remainedValue;
        consumedVal += dayValue;
        if (dayValue <= 0) {
          if (mle)
            dp.projectPlans.remove(mle);
        } else {
          if (mle) {
            mle.element.time = dayValue;
            check(mle.element.time);
            mle.element.modified = true;
          }
          else
            dp.projectPlans.push(newMListElement(ProjectPlanEmbedded.New({ time: dayValue, project: project, label: label })))
        }
        recalculateRemaining(dp);
      });

      workingDays.forEach(d => {
        var dp = p.dayPlans[d][key];
        if (dp && dp.remainingTime < 0) {
          var mle = dp.projectPlans.singleOrNull(a => is(a.element.project, project) && is(a.element.label, label));
          if (mle) {
            var requiredTime = Math.min(mle.element.time, -dp.remainingTime);

            range.days.forEach(d2 => {
              if (requiredTime > 0) {
                var dp2 = p.dayPlans[d2]?.[key];
                if (dp2 && dp2.remainingTime > 0) {
                  var inc = Math.min(requiredTime, dp2.remainingTime);
                  requiredTime -= inc;
                  mle!.element.time -= inc;
                  check(mle!.element.time);
                  mle!.element.modified = true;
                  if (mle?.element.time == 0) {
                    dp.projectPlans.remove(mle);
                    dp.modified = true;
                  }

                  var mle2 = dp2.projectPlans.singleOrNull(a => is(a.element.project, project) && is(a.element.label, label));
                  if (mle2 == null)
                    dp2.projectPlans.push(newMListElement(ProjectPlanEmbedded.New({ time: inc, project: project, label: label })));
                  else {
                    mle2.element.time += inc;
                    check(mle2.element.time);
                    mle2.element.modified = true;
                  }

                  recalculateRemaining(dp2);
                  recalculateRemaining(dp);
                }
              }
            });
          }
        }
      });
    });

    forceUpdate();
  }

  function recalculateAllRemaining() {
    if (p.dayPlans.dictionary)
      Object.values(p.dayPlans.dictionary).notNull().forEach(plan => {
        plan.remainingTime = plan.availableTime - plan.projectPlans.sum(a => a.element.time);
        plan.modified = true;
      });
  }

  function getRangePlans(range: PlanRange) {
    return range.days.map(d => p.dayPlans[d]).notNull().flatMap(dic => Object.values(dic));
  }

  function toTotalHours(val: number, numUsers: number, range: PlanRange) {

    switch (p.model.valueType) {
      case 'TotalHours':
        return round2(val);

      case 'TotalDays':
        return round2(val * 8);

      case 'TypicalDay':
        return round2(val * numUsers * range.workingDays);

      default:
        throw new Error("Unexpected " + p.model.valueType);
    }
  }

  function toValueType(val: number, numUsers: number, workingDays: number) {

    switch (p.model.valueType) {
      case 'TotalHours':
        return val;

      case 'TotalDays':
        return val / 8;

      case 'TypicalDay':
        return val / (numUsers * workingDays);

      default:
        throw new Error("Unexpected " + p.model.valueType);
    }
  }

  async function addProjects(): Promise<boolean> {
    var model = p.model;
    var group = p.group;

    if (UserEntity.isLite(model.userOrGroup)) {
      var project = await Finder.find<ProjectEntity>({
        queryName: ProjectEntity,
        filterOptions: [{
          token: ProjectEntity.token(a => a.entity).expression<UserEntity[]>("InvolvedUsers").notAny(),
          operation: 'EqualTo',
          value: model.userOrGroup,
          frozen: true
        }],
      });

      if (project == null)
        return false;

      var pms = await Finder.fetchEntities({
        queryName: ProjectMemberEntity,
        filterOptions: [
          { token: ProjectMemberEntity.token(a => a.project), value: project },
          { token: ProjectMemberEntity.token(a => a.user), value: model.userOrGroup },
        ],
      });

      var pm = pms.singleOrNull();

      if (pm) {
        pm.deleted = false;
        pm.onlyForAccess = false;
        pm.modified = true;
      }
      else {
        pm = ProjectMemberEntity.New({ project: project, user: model.userOrGroup, protocolAccess: "Read" });
      }
      var pack = await Operations.API.executeEntity(pm, ProjectMemberOperation.Save);

      Operations.notifySuccess();

      await Navigator.view(pack);
      return true;
    }
    else if (group) {
      var project = await Finder.find<ProjectEntity>({
        queryName: ProjectEntity,
        filterOptions: [{
          token: ProjectEntity.token(a => a.entity),
          operation: 'IsNotIn',
          value: group.projects.map(p => p.element),
          frozen: true
        }],
      });

      if (project == null)
        return false;

      group.projects.push(newMListElement(project));
      group.modified = true;

      var gpack = await Operations.API.executeEntity(group, PlanningGroupOperation.Save);


      p.reloadGroup();
      Operations.notifySuccess();

      await Navigator.view(gpack);
      return true;
    }
    return false;
  }

  async function removeProject(project: Lite<ProjectEntity>): Promise<boolean> {

    var model = p.model;
    var group = p.group;

    if (UserEntity.isLite(model.userOrGroup)) {
      var pms = await Finder.fetchEntities({
        queryName: ProjectMemberEntity,
        filterOptions: [
          { token: ProjectMemberEntity.token(a => a.project), value: project },
          { token: ProjectMemberEntity.token(a => a.user), value: model.userOrGroup },
        ],
      });

      var pm = pms.single();

      var s = await SelectorModal.chooseEnum(RemoveProjectFromUser,
        RemoveProjectFromUser.values(), { title: ProjectMessage.SelectHowToRemoveTheProjectMember.niceToString(), message: '' });

      if (s == null)
        return false;
      else if (s == "DeleteProjectMember") {
        await Operations.API.deleteEntity(pm, ProjectMemberOperation.Delete);
        Operations.notifySuccess();
      }
      else if (s == "HideProjectForPlanningOnly") {
        pm.onlyForAccess = true;
        pm.hideInMyProject = true;
        pm.modified = true;
        await Operations.API.executeEntity(pm, ProjectMemberOperation.Save);
        Operations.notifySuccess();
      }
      return true;
    }
    else if (group) {
      const ans = await MessageModal.show({
        style: "warning",
        buttonHtmlAttributes: r => r == "yes" ? { className: "btn-warning" } : undefined,
        title: ResourcePlanMessage.RemoveProjectFromGroup.niceToString(),
        message: <div>
          <p>{ResourcePlanMessage.AreYouSureYouWantToRemove0ProjectFrom1Group.niceToString(getToString(project), getToString(model.userOrGroup))}</p>
        </div>,
        buttonContent: b => b == "yes" ? <span><FontAwesomeIcon icon={"circle-minus"} />&nbsp;{ResourcePlanMessage.RemoveProjectFromGroup.niceToString()}</span> : undefined,
        buttons: "yes_cancel",
      });

      if (ans != 'yes')
        return false;

      var mle = group.projects.single(p => is(p.element, project));
      group.projects.remove(mle);
      group.modified = true;

      var gpack = await Operations.API.executeEntity(group, PlanningGroupOperation.Save);

      p.reloadGroup();
      Operations.notifySuccess();
      await Navigator.view(gpack);
      return true;
    }
    else
      return false;
  }

  function renderWorkLogSearchValue(
    range: PlanRange,
    worklogDuration: number,
    worklogCost: number,
    f: { project?: Lite<ProjectEntity>, label: Lite<LabelEntity> | null, user?: Lite<UserEntity>, isAbsence: boolean | null, allWorkLogs?: boolean }
  ) {
    return (
      <>
        <div className={classes("d-flex align-bottom pt-1", p.model.showBillable ? "justify-content-between" : "justify-content-end")} >
          {p.model.showBillable && <SearchValue findOptions={{
            queryName: WorkLogEntity,
            includeDefaultFilters: false,
            filterOptions: [
              {
                token: WorkLogEntity.token(a => a.entity.billable?.orderPosition.entity?.type),
                value: OrderPositionType.value('Billable')
              },
              f.user ? {
                token: WorkLogEntity.token(a => a.user),
                value: f.user
              } : {
                token: WorkLogEntity.token(a => a.user),
                operation: 'IsIn',
                value: [...p.users]
              },
              f.isAbsence != null ? {
                token: WorkLogEntity.token(a => a.task!.entity?.avoidConsecutiveWorkLimit),
                value: f.isAbsence
              } : undefined,
              f.allWorkLogs || f.isAbsence ? undefined :
                f.project ? { token: WorkLogEntity.token(a => a.task.entity?.project), value: f.project } :
                  { token: WorkLogEntity.token(a => a.task.entity?.project), operation: 'IsNotIn', value: projects! },
              { token: WorkLogEntity.token(a => a.date), operation: "GreaterThanOrEqual", value: range.start },
              { token: WorkLogEntity.token(a => a.date), operation: "LessThanOrEqual", value: range.end },
              (!f.label && f.project) ? { token: WorkLogEntity.token(a => a.task.entity!.labels).all().append(l => l.forPlanning), value: false } : undefined,
              f.label ? { token: WorkLogEntity.token(a => a.task.entity!.labels).any(), value: f.label } : undefined,
            ],
            groupResults: true,
            columnOptionsMode: "ReplaceAll",
            columnOptions: [
              f.project ? undefined : { token: WorkLogEntity.token("Project") },
              f.user ? undefined : { token: WorkLogEntity.token(a => a.user) },
              { token: WorkLogEntity.token(a => a.entity).expression("Cost").sum(), summaryToken: WorkLogEntity.token(a => a.entity).expression("Cost").sum() },
            ]
          }}
            valueToken={WorkLogEntity.token(a => a.entity).expression("Cost").sum()}
            isLink
            initialValue={worklogCost}
            onRender={(val, controller) => <span className="sf-pointer me-1" onClick={controller.handleClick} title={WorkLogEntity.nicePluralName()}
              style={{
                color: billableLeftColor,
                padding: "0px 5px",
                whiteSpace: "nowrap",
                border: "1px solid lightgray",
                backgroundColor: 'white'
              }}>
              <small>{val == null ? "…" : format.format(val)} €</small>
            </span>}
          />}

          <SearchValue findOptions={{
            queryName: WorkLogEntity,
            includeDefaultFilters: false,
            filterOptions: [
              f.user ? {
                token: WorkLogEntity.token(a => a.user),
                value: f.user
              } : {
                token: WorkLogEntity.token(a => a.user),
                operation: 'IsIn',
                value: [...p.users]
              },
              f.isAbsence != null ? {
                token: WorkLogEntity.token(a => a.task!.entity?.avoidConsecutiveWorkLimit),
                value: f.isAbsence
              } : undefined,
              f.allWorkLogs || f.isAbsence ? undefined :
                f.project ? { token: WorkLogEntity.token(a => a.task.entity?.project), value: f.project } :
                  { token: WorkLogEntity.token(a => a.task.entity?.project), operation: 'IsNotIn', value: projects! },
              { token: WorkLogEntity.token(a => a.date), operation: "GreaterThanOrEqual", value: range.start },
              { token: WorkLogEntity.token(a => a.date), operation: "LessThanOrEqual", value: range.end },
              (!f.label && f.project) ? { token: WorkLogEntity.token(a => a.task.entity!.labels).all().append(l => l.forPlanning), value: false } : undefined,
              f.label ? { token: WorkLogEntity.token(a => a.task.entity!.labels).any(), value: f.label } : undefined,
            ],
            groupResults: true,
            columnOptionsMode: "ReplaceAll",
            columnOptions: [
              f.project ? undefined : { token: WorkLogEntity.token("Project") },
              f.user ? undefined : { token: WorkLogEntity.token(a => a.user) },
              { token: WorkLogEntity.token(a => a.duration).sum(), summaryToken: WorkLogEntity.token(a => a.duration).sum() },
            ]
          }}
            valueToken={WorkLogEntity.token(a => a.duration).sum()}
            isLink
            initialValue={worklogDuration}
            onRender={(val, controller) => <span className="sf-pointer" onClick={controller.handleClick} title={WorkLogEntity.nicePluralName()}
              style={{
                backgroundColor: gradient.getColor(range.availableTime && val ? val / range.availableTime : 0).toString(),
                padding: "0px 5px",
                border: "1px solid lightgray"
              }}>
              <small>{val == null ? "…" : format.format(toValueType(val, f.user ? 1 : p.users.length, range.workingDays))}</small>
            </span>}
          />

        </div >
      </>
    );
  }

  function renderChevron(name: string) {
    return (
      listHasManyUsers && <a href="#" onClick={() => setShowDetail({ ...showDetail, [name]: !showDetail[name] })}
        style={{ marginLeft: "5px", color: "#d5dbe1" }}>
        <FontAwesomeIcon icon={showDetail[name] ? "chevron-down" : "chevron-right"} />&nbsp;
      </a>
    );
  }

  function getAbsenceDayBackground(dayPlans: DayPlanEntity[]) {

    if (viewType != ResourcePlanViewType.value('Daily'))
      return undefined;

    if (dayPlans.length != 1)
      return undefined;

    var plan = dayPlans.first();

    var hasrawHolidayTime = round2(dayPlans.sum(dp => (dp.isHolidayFromCalendar ? dp.availableTime : 0)));
    var rawOutlookAbsenceTime = round2(dayPlans.sum(dp => (dp.outlookAbsenceTime ?? 0)));
    var rawOtherAbsenceTime = round2(dayPlans.sum(dp => (dp.otherAbsenceTime ?? 0)));

    return plan.isHolidayFromCalendar || plan.outlookAbsenceTime > 0 || plan.otherAbsenceTime > 0 ? '#ffb6c180' : undefined;
  }


  function renderAvailableTime() {
    return (
      <>
        <tr>
          <td >
            <div className="d-flex justify-content-between">
              <span>
                {renderChevron("AvialableTime")}
                <strong> {DayPlanEntity.nicePropertyName(a => a.availableTime)} </strong>
              </span>
              {ranges.some(r => !r.isFullyAvailable && !r.isWeekend) && <button className="btn btn-sm btn-outline-warning" style={{ padding: "1px 5px" }} onClick={handleGetDefault} title={ResourcePlanMessage.GetDefault.niceToString()}>
                <FontAwesomeIcon icon={"wand-magic"} />
              </button>}
            </div>
          </td>

          {/* default weekly plan */}
          <td className={p.showWorkLog ? "align-top" : "align-middle"} style={{ padding: '2px' }} >
            <NumberBox
              validateKey={isDecimalKey}
              formControlClass="form-control form-control-xs"
              format={format}
              value={toValueType(p.users.sum(u => p.contracts[liteKey(u)] ?? 8) * 5, p.users.length, 5)}
              onChange={() => null}
              readonly
              htmlAttributes={{ style: { backgroundColor: gradient.getColor(1).toString() } }}
            />
          </td>

          {
            ranges.map(range => {
              var worklogDuration = range.days.flatMap(d => workLogs?.[d] ?? []).sum(w => w.duration);
              var worklogCost = range.days.flatMap(d => workLogs?.[d] ?? []).sum(w => w.cost);
              let plans = getRangePlans(range).map(dp => clearAsNull(dp)).notNull();
              var rawAvailableTime = plans.sum(dp => dp.availableTime);

              return (
                <td key={range.start} className="align-middle" style={{ padding: '2px', backgroundColor: getAbsenceDayBackground(plans) }} >
                  <NumberBox validateKey={isDecimalKey} formControlClass="form-control form-control-xs"
                    format={format}
                    value={toValueType(rawAvailableTime, p.users.length, range.workingDays)}
                    onChange={val => handleChangeAvailableTime(range, val ?? 0)}
                    htmlAttributes={{ style: { backgroundColor: gradient.getColor(range.availableTime ? rawAvailableTime / range.availableTime : 0).toString() } }}
                  />
                  {p.showWorkLog && workLogs && renderWorkLogSearchValue(range, worklogDuration, worklogCost, { label: null, allWorkLogs: true, isAbsence: null })}
                </td>);
            })
          }

        </tr >

        {
          showDetail['AvialableTime'] && listHasManyUsers && p.users.map(u =>
            <tr key={u.id} className="table-light">
              <td className="ps-5" >
                <div className="d-flex align-items-center"><SmallProfilePhoto user={u} className="me-2" /> {getToString(u)}</div>
              </td>

              {/* default user weekly plan */}
              <td className={p.showWorkLog ? "align-top" : "align-middle"} style={{ padding: '2px' }} >
                <NumberBox
                  validateKey={isDecimalKey}
                  formControlClass="form-control form-control-xs"
                  format={format}
                  value={toValueType((p.contracts[liteKey(u)] ?? 8) * 5, 1, 5)}
                  onChange={() => null}
                  readonly
                  htmlAttributes={{ style: { backgroundColor: gradient.getColor(1).toString() } }}
                />
              </td>

              {ranges.map(range => {
                var worklogDuration = range.days.flatMap(d => workLogs?.[d] ?? []).filter(w => is(w.user, u)).sum(w => w.duration);
                var worklogCost = range.days.flatMap(d => workLogs?.[d] ?? []).filter(w => is(w.user, u)).sum(w => w.cost);
                let userPlans = getRangePlans(range).map(dp => clearAsNull(dp)).notNull().filter(p => is(p.user, u));
                var rawAvailableTime = userPlans.sum(dp => dp.availableTime);

                return (<td key={range.start} className="align-middle" style={{ padding: '2px', backgroundColor: getAbsenceDayBackground(userPlans) }} >
                  <NumberBox validateKey={isDecimalKey} formControlClass="form-control form-control-xs"
                    format={format}
                    value={toValueType(rawAvailableTime, 1, range.workingDays)}
                    onChange={val => handleChangeAvailableTime(range, val ?? 0, u)}
                    htmlAttributes={{ style: { backgroundColor: gradient.getColor(range.availableTime ? rawAvailableTime / range.availableTime : 0).toString() } }}
                  />
                  {p.showWorkLog && workLogs && renderWorkLogSearchValue(range, worklogDuration, worklogCost, { user: u, label: null, isAbsence: null, allWorkLogs: true })}
                </td>)
              })}
            </tr>)
        }
      </>
    );
  }

  function renderHolidayAndAbsences() {
    return (
      <>
        <tr>
          <td  >
            <div className="d-flex justify-content-between">
              <span>
                {renderChevron("Holiday")}
                {ResourcePlanMessage.HolidayAndAbsences.niceToString()}
              </span>
            </div>
          </td>
          <td></td>

          {
            ranges.map(range => {
              var worklogDuration = range.days.flatMap(d => workLogs?.[d] ?? []).filter(a => a.isAbsence).sum(w => w.duration);
              var worklogCost = range.days.flatMap(d => workLogs?.[d] ?? []).filter(a => a.isAbsence).sum(w => w.cost);

              var dayPlans = getRangePlans(range).map(dp => clearAsNull(dp)).notNull();

              var rawHolidayTime = round2(dayPlans.sum(dp => (dp.isHolidayFromCalendar ? dp.availableTime : 0)));
              var rawOutlookAbsenceTime = round2(dayPlans.sum(dp => (dp.outlookAbsenceTime ?? 0)));
              var rawOtherAbsenceTime = round2(dayPlans.sum(dp => (dp.otherAbsenceTime ?? 0)));
              var rawHolidayAndAbscencesTime = rawHolidayTime + rawOutlookAbsenceTime + rawOtherAbsenceTime;

              return (
                <td key={range.start} className="align-middle" style={{ padding: '2px', backgroundColor: getAbsenceDayBackground(dayPlans) }} >
                  <NumberBox validateKey={isDecimalKey} formControlClass="form-control form-control-xs"
                    format={format}
                    value={toValueType(rawHolidayAndAbscencesTime, p.users.length, range.workingDays)}
                    onChange={val => handleChangeAbsenceTime(range, val ?? 0)}
                    htmlAttributes={{
                      style: {
                        backgroundColor: gradient.getColor(range.availableTime ? rawHolidayAndAbscencesTime / range.availableTime : 0).toString(),
                        opacity: range.isFullyAvailable ? undefined : 0,

                      },
                      title: `Holidays: ${toValueType(rawHolidayTime, p.users.length, range.workingDays)}\n` +
                        `Outlook: ${toValueType(rawOutlookAbsenceTime, p.users.length, range.workingDays)}\n` +
                        `Other: ${toValueType(rawOtherAbsenceTime, p.users.length, range.workingDays)}`
                    }}
                  />
                  {p.showWorkLog && workLogs && renderWorkLogSearchValue(range, worklogDuration, worklogCost, { label: null, isAbsence: true })}
                </td>);
            })
          }

        </tr >

        {
          showDetail['Holiday'] && listHasManyUsers && p.users.map(u =>
            <tr key={u.id} className="table-light">
              <td className="ps-5" >
                <div className="d-flex align-items-center"><SmallProfilePhoto user={u} className="me-2" /> {getToString(u)}</div>
              </td>
              <td></td>

              {ranges.map(range => {
                var worklogDuration = range.days.flatMap(d => workLogs?.[d] ?? []).filter(w => is(w.user, u)).filter(a => a.isAbsence).sum(w => w.duration);
                var worklogCost = range.days.flatMap(d => workLogs?.[d] ?? []).filter(w => is(w.user, u)).filter(a => a.isAbsence).sum(w => w.cost);


                var dayPlans = getRangePlans(range).map(dp => clearAsNull(dp)).notNull().filter(dp => is(dp.user, u));

                var rawHolidayTime = round2(dayPlans.sum(dp => (dp.isHolidayFromCalendar ? dp.availableTime : 0)));
                var rawOutlookAbsenceTime = round2(dayPlans.sum(dp => (dp.outlookAbsenceTime ?? 0)));
                var rawOtherAbsenceTime = round2(dayPlans.sum(dp => (dp.otherAbsenceTime ?? 0)));
                var rawHolidayAndAbscencesTime = rawHolidayTime + rawOutlookAbsenceTime + rawOtherAbsenceTime;

                return (<td key={range.start} className="align-middle" style={{ padding: '2px', backgroundColor: getAbsenceDayBackground(dayPlans) }} >
                  <NumberBox validateKey={isDecimalKey} formControlClass="form-control form-control-xs"
                    format={format}
                    value={toValueType(rawHolidayAndAbscencesTime, 1, range.workingDays)}
                    onChange={val => handleChangeAbsenceTime(range, val ?? 0, u)}
                    htmlAttributes={{
                      style: {
                        backgroundColor: gradient.getColor(range.availableTime ? rawHolidayAndAbscencesTime / range.availableTime : 0).toString(),
                        opacity: range.isFullyAvailable ? undefined : 0,

                      },
                      title: `Holidays: ${toValueType(rawHolidayTime, p.users.length, range.workingDays)}\n` +
                        `Outlook: ${toValueType(rawOutlookAbsenceTime, p.users.length, range.workingDays)}\n` +
                        `Other: ${toValueType(rawOtherAbsenceTime, p.users.length, range.workingDays)}`
                    }}
                  />
                  {p.showWorkLog && workLogs && renderWorkLogSearchValue(range, worklogDuration, worklogCost, { user: u, label: null, isAbsence: true })}
                </td>)
              })}
            </tr>)
        }
      </>
    );
  }

  function renderUpcomingProjects() {
    return (
      <>
        <tr>
          <td  >
            <div className="d-flex justify-content-between">
              <span>
                {renderChevron("UpcomingProjects")}
                <strong>{DayPlanEntity.nicePropertyName(d => d.upcomingProjectsTime)}</strong>
              </span>
            </div>
            <small style={{ display: "block", color: "gray", marginLeft: 25, maxWidth: 400 }} >{ResourcePlanMessage.TheseAreProjectsThatAreCurrentlyBeingPlannedSuchAsProjectsThatAriseFromWinningTenders.niceToString()}</small>
          </td>
          <td></td>

          {
            ranges.map(range => {
              var dayPlans = getRangePlans(range).map(dp => clearAsNull(dp)).notNull();

              var rawUpcomingProjectsTime = round2(dayPlans.sum(dp => (dp.upcomingProjectsTime)));

              return (
                <td key={range.start} className="align-middle" style={{ padding: '2px' }} >
                  <NumberBox validateKey={isDecimalKey} formControlClass="form-control form-control-xs"
                    format={format}
                    value={toValueType(rawUpcomingProjectsTime, p.users.length, range.workingDays)}
                    onChange={val => handleChangeUpcomingProjectTime(range, val ?? 0)}
                    htmlAttributes={{
                      style: {
                        backgroundColor: gradient.getColor(range.availableTime ? rawUpcomingProjectsTime / range.availableTime : 0).toString(),
                        opacity: range.isFullyAvailable ? undefined : 0,

                      }
                    }}
                  />
                </td>);
            })
          }

        </tr >

        {
          showDetail['UpcomingProjects'] && listHasManyUsers && p.users.map(u =>
            <tr key={u.id} className="table-light">
              <td className="ps-5" >
                <div className="d-flex align-items-center"><SmallProfilePhoto user={u} className="me-2" /> {getToString(u)}</div>
              </td>
              <td></td>

              {ranges.map(range => {
                var dayPlans = getRangePlans(range).map(dp => clearAsNull(dp)).notNull().filter(dp => is(dp.user, u));

                var rawUserUpcomingProjectsTime = round2(dayPlans.sum(dp => dp.upcomingProjectsTime));

                return (<td key={range.start} className="align-middle" style={{ padding: '2px' }} >
                  <NumberBox validateKey={isDecimalKey} formControlClass="form-control form-control-xs"
                    format={format}
                    value={toValueType(rawUserUpcomingProjectsTime, 1, range.workingDays)}
                    onChange={val => handleChangeUpcomingProjectTime(range, val ?? 0, u)}
                    htmlAttributes={{
                      style: {
                        backgroundColor: gradient.getColor(range.availableTime ? rawUserUpcomingProjectsTime / range.availableTime : 0).toString(),
                        opacity: range.isFullyAvailable ? undefined : 0,
                      }
                    }}
                  />
                </td>)
              })}
            </tr>)
        }
      </>
    );
  }

  function updateDefaultWeeklyValue(val: number) {
    switch (p.model.valueType) {
      case 'TotalHours':
        return round2(val);

      case 'TotalDays':
        return round2(val * 8);

      case 'TypicalDay':
        return round2(val * 5);

      default:
        throw new Error("Unexpected " + p.model.valueType);
    }
  }

  function setUserDefaultPlan(user: Lite<UserEntity>, projectLabel: ProjectLabelInfo, value: number) {

    value = updateDefaultWeeklyValue(value);

    var plan = defaultPlans!.filter(dp => is(dp.user, user) && is(dp.project, projectLabel.project) && is(dp.label, projectLabel.label)).firstOrNull();
    if (value == 0) {
      if (plan != null) {
        Operations.API.deleteEntity(plan, DefaultWeeklyProjectPlanOperation.Delete).then(() => {
          defaultPlans?.remove(plan!);
          forceUpdate();
        });
      }
      return;
    }

    if (plan == null) {
      plan = DefaultWeeklyProjectPlanEntity.New({
        user: user,
        project: projectLabel.project,
        label: projectLabel.label,
      });
      defaultPlans!.push(plan);
    }
    plan.time = value;
    plan.modified = true;
    Operations.API.executeEntity(plan, DefaultWeeklyProjectPlanOperation.Save).then(pack => {
      defaultPlans?.remove(plan!);
      defaultPlans?.push(pack.entity)
      forceUpdate();
    });
  }

  function renderProjects() {
    return (
      <>
        {projectLabels && projectLabels.map(projectLabel => {
          var projectLabelCaption = projectLabel.project.id! + "/" + projectLabel.label?.id;
          var projectDefaultPlans = defaultPlans?.filter(dp => is(dp.project, projectLabel.project) && is(dp.label, projectLabel.label));
          return (
            <React.Fragment key={projectLabelCaption}>
              < tr >
                <td >
                  <div className="d-flex justify-content-between">
                    <span>
                      {renderChevron(projectLabelCaption)}
                      <EntityLink lite={projectLabel.project} /> {projectLabel.label && <EntityLink lite={projectLabel.label} />}
                      {projectLabel.label == null && !ProjectEntity.isLite(p.model.userOrGroup) && <a href="#" onClick={e => {
                        e.preventDefault();
                        removeProject(projectLabel.project).then(r => {
                          if (r) {
                            updateVersion();
                            recalculateAllRemaining();
                          }
                        });
                      }}
                        style={{ marginLeft: "5px", color: "#d5dbe1" }}>
                        <FontAwesomeIcon icon="circle-minus" />
                      </a>}
                    </span>
                  </div>
                  {projectLabel.label == null && <small style={{ display: "block", color: "gray", marginLeft: 25 }}>{ProjectMessage.ProjectDurationIsFrom0To1.niceToString(projectLabel.startDate ?? "-", projectLabel.endDate ?? "-")}</small>}
                  {projectLabel.label == null && canSeeOrders && <small style={{ display: "block", color: "gray", marginLeft: 25 }}>{projectLabel.averageDailyRate == null ? ResourcePlanMessage.AverageDailyRateIsNotDefined.niceToString() :
                    ResourcePlanMessage.AverageDailyRateIs0.niceToString(projectLabel.averageDailyRate)}</small>}
                </td>

                {/* default weekly plan */}
                <td className={"align-top"} style={{ padding: '2px' }} >
                  <NumberBox validateKey={isDecimalKey} formControlClass="form-control form-control-xs"
                    format={format}
                    value={toValueType(projectDefaultPlans?.sum(dp => dp.time) ?? 0, p.users.length, 5)}
                    onChange={val => {
                      p.users.map(u => setUserDefaultPlan(u, projectLabel, (val ?? 0) / p.users.length));
                      forceUpdate();
                    }}
                  />
                </td>

                {ranges.map(range => {
                  var plans = getRangePlans(range).map(dp => clearAsNull(dp)).notNull();

                  var worklogDuration = range.days.flatMap(d => workLogs?.[d] ?? [])
                    .filter(w => w.isAbsence == false && is(w.project, projectLabel.project) && is(w.label, projectLabel.label)).sum(w => w.duration);

                  var worklogCost = range.days.flatMap(d => workLogs?.[d] ?? [])
                    .filter(w => w.isAbsence == false && is(w.project, projectLabel.project) && is(w.label, projectLabel.label)).sum(w => w.cost);

                  var rawPlannedTime = plans.flatMap(p => p.projectPlans).filter(a => is(a.element.project, projectLabel.project) &&
                    is(a.element.label, projectLabel.label)).sum(p => p.element.time);

                  return (<td key={range.start} style={{ padding: '2px', backgroundColor: getAbsenceDayBackground(plans) }}>
                    <NumberBox validateKey={isDecimalKey} formControlClass="form-control form-control-xs"
                      format={format}
                      value={toValueType(rawPlannedTime, p.users.length, range.workingDays)}
                      onChange={val => handleChangeProjectTime(range, projectLabel.project, val ?? 0, projectLabel.label)}
                      htmlAttributes={{
                        style: {
                          backgroundColor: gradient.getColor(range.availableTime ? rawPlannedTime / range.availableTime : 0).toString(),
                          opacity: range.isFullyAvailable ? undefined : 0,
                        }
                      }}
                    />
                    {canSeeOrders && projectLabel.averageDailyRate != null && rawPlannedTime > 0 && p.model.showForecast && <div className="px-1 mt-1"
                      style={{
                        textAlign: 'end',
                        whiteSpace: "nowrap",
                        color: "forestgreen",
                        border: "1px solid lightgray"
                      }}>
                      <strong>{moneyFormat.format(rawPlannedTime / 8 * projectLabel.averageDailyRate)} €</strong>
                    </div>}
                    {p.showWorkLog && workLogs && renderWorkLogSearchValue(range, worklogDuration, worklogCost, { project: projectLabel.project, label: projectLabel.label, isAbsence: false })}
                  </td>);
                })}
              </tr>
              {showDetail[projectLabelCaption] && listHasManyUsers && p.users.map(u => {
                var userDefualtPlan = projectDefaultPlans?.filter(dp => is(dp.user, u)).singleOrNull();
                return (<tr key={u.id} className="table-light">
                  <td className="ps-5" >
                    <div className="d-flex align-items-center"><SmallProfilePhoto user={u} className="me-2" /> {getToString(u)}</div>
                  </td>

                  {/* user default weekly plan */}
                  <td className={"align-middle"} style={{ padding: '2px' }} >
                    <NumberBox validateKey={isDecimalKey} formControlClass="form-control form-control-xs"
                      format={format}
                      value={toValueType(userDefualtPlan?.time ?? 0, 1, 5)}
                      onChange={val => {
                        setUserDefaultPlan(u, projectLabel, val ?? 0);
                        forceUpdate();
                      }}
                    />
                  </td>


                  {ranges.map(range => {
                    var worklogDuration = range.days.flatMap(d => workLogs?.[d] ?? [])
                      .filter(w => w.isAbsence == false && is(w.project, projectLabel.project) && is(w.label, projectLabel.label) && is(w.user, u)).sum(w => w.duration);

                    var worklogCost = range.days.flatMap(d => workLogs?.[d] ?? [])
                      .filter(w => w.isAbsence == false && is(w.project, projectLabel.project) && is(w.label, projectLabel.label) && is(w.user, u)).sum(w => w.cost);

                    var userPlans = getRangePlans(range).map(dp => clearAsNull(dp)).notNull().filter(p => is(p.user, u));
                    var rawPlannedTime = userPlans.flatMap(p => p.projectPlans).filter(a => is(a.element.project, projectLabel.project) &&
                      is(a.element.label, projectLabel.label)).sum(p => p.element.time);
                    return (
                      <td key={range.start} className="align-middle" style={{ padding: '2px', backgroundColor: getAbsenceDayBackground(userPlans) }} >
                        <NumberBox validateKey={isDecimalKey} formControlClass="form-control form-control-xs"
                          format={format}
                          value={toValueType(rawPlannedTime, 1, range.workingDays)}
                          onChange={val => handleChangeProjectTime(range, projectLabel.project, val ?? 0, projectLabel.label, u)}
                          htmlAttributes={{ style: { backgroundColor: gradient.getColor(range.availableTime ? rawPlannedTime / range.availableTime : 0).toString() } }}
                        />
                        {canSeeOrders && projectLabel.averageDailyRate != null && rawPlannedTime > 0 && p.model.showForecast && <div className="px-1 mt-1"
                          style={{
                            minWidth: 100,
                            whiteSpace: "nowrap",
                            color: "forestgreen",
                            border: "1px solid lightgray"
                          }}>
                          <strong>{moneyFormat.format(rawPlannedTime / 8 * projectLabel.averageDailyRate)} €</strong>
                        </div>}
                        {p.showWorkLog && workLogs && renderWorkLogSearchValue(range, worklogDuration, worklogCost, { project: projectLabel.project, label: projectLabel.label, user: u, isAbsence: false })}
                      </td>)
                  })}
                </tr>);
              })
              }
            </React.Fragment>
          )
        })}
      </>
    );
  }

  function renderOtherProjectsPlanSearchValue(range: PlanRange, planTime: number, user?: Lite<UserEntity>) {
    return (
      <SearchValue findOptions={{
        queryName: DayPlanEntity,
        includeDefaultFilters: false,
        groupResults: true,
        filterOptions: [
          user ? {
            token: DayPlanEntity.token(a => a.user),
            value: user
          } : {
            token: DayPlanEntity.token(a => a.user),
            operation: 'IsIn',
            value: p.users
          },
          { token: DayPlanEntity.token(a => a.entity.projectPlans).element().append(pp => pp.project), operation: 'IsNotIn', value: projects! },
          { token: DayPlanEntity.token(a => a.date), operation: "GreaterThanOrEqual", value: range.start },
          { token: DayPlanEntity.token(a => a.date), operation: "LessThanOrEqual", value: range.end },
        ],
        columnOptionsMode: "ReplaceAll",
        columnOptions: [
          user ? undefined : { token: DayPlanEntity.token(a => a.user) },
          { token: DayPlanEntity.token(a => a.entity.projectPlans).element().append(p => p.project) },
          {
            token: DayPlanEntity.token(a => a.entity.projectPlans).element().append(p => p.time).sum(),
            summaryToken: DayPlanEntity.token(a => a.entity.projectPlans).element().append(p => p.time).sum()
          },
        ]
      }}
        valueToken={DayPlanEntity.token(a => a.entity.projectPlans).element().append(p => p.time).sum()}
        isLink
        badgeColor="light"
        initialValue={planTime}
        onRender={(val, controller) =>
          <div className="px-1 sf-pointer" onClick={controller.handleClick}
            style={{
              color: val < 0 ? 'red' : "gray",
              backgroundColor: gradient.getColor(range.availableTime && val ? val / range.availableTime : 0).toString(),
              border: "1px solid gray"
            }}>
            <small>{val == null ? "…" : format.format(toValueType(val, user ? 1 : p.users.length, range.workingDays))}</small>
          </div>}
      />
    );
  }

  function renderOtherProjects() {

    var otherProjectDefaultPlans = defaultPlans?.filter(dp => !projects!.some(p => is(dp.project, p)));

    return (
      <>
        {
          <tr>
            <td >
              <div className="d-flex justify-content-between">
                <span>
                  {renderChevron("OtherProjects")}
                  <strong>{ResourcePlanMessage.OtherProjects.niceToString()}</strong></span>
              </div>
            </td>

            {/* default weekly plan */}
            <td className={classes(p.model.showWorkLog ? "align-top" : "align-middle", "text-end")} style={{ padding: "2px" }}>
              <div className="px-1"
                style={{
                  border: "1px solid gray"
                }}><small>{format.format(toValueType(otherProjectDefaultPlans?.sum(dp => dp.time) ?? 0, p.users.length, 5))}</small>

              </div>
            </td>

            {ranges.map(range => {
              var plans = getRangePlans(range).map(dp => clearAsNull(dp)).notNull();
              var worklogDuration = range.days.flatMap(d => workLogs?.[d] ?? []).filter(w => w.isAbsence == false && !projects!.some(p => is(p, w.project))).sum(w => w.duration);
              var worklogCost = range.days.flatMap(d => workLogs?.[d] ?? []).filter(w => w.isAbsence == false && !projects!.some(p => is(p, w.project))).sum(w => w.cost);
              var planTime = plans.flatMap(p => p.projectPlans).filter(a => !projects!.some(p => is(a.element.project, p))).sum(p => p.element.time);
              return (
                <td key={range.start} className="align-middle justify-content-end text-end" style={{ padding: "2px" }}>
                  {renderOtherProjectsPlanSearchValue(range, planTime)}
                  {p.showWorkLog && workLogs && renderWorkLogSearchValue(range, worklogDuration, worklogCost, { label: null, isAbsence: false })}
                </td>);
            })}
          </tr>
        }
        {
          showDetail['OtherProjects'] && listHasManyUsers && p.users.map(u => <tr key={u.id} className="table-light">
            <td className="ps-5">
              <div className="d-flex align-items-center"><SmallProfilePhoto user={u} className="me-2" /> {getToString(u)}</div>
            </td>
            <td></td>

            {ranges.map(range => {
              var worklogDuration = range.days.flatMap(d => workLogs?.[d] ?? []).filter(w => w.isAbsence == false && is(u, w.user) && !projects!.some(p => is(p, w.project))).sum(w => w.duration);
              var worklogCost = range.days.flatMap(d => workLogs?.[d] ?? []).filter(w => w.isAbsence == false && is(u, w.user) && !projects!.some(p => is(p, w.project))).sum(w => w.cost);
              var planTime = getRangePlans(range).map(dp => clearAsNull(dp)).notNull()
                .filter(p => is(p.user, u))
                .flatMap(p => p.projectPlans).filter(a => !projects!.some(p => is(a.element.project, p))).sum(p => p.element.time);
              return (
                <td key={range.start} className="align-middle text-end" style={{ padding: "2px" }} >
                  {renderOtherProjectsPlanSearchValue(range, planTime, u)}
                  {p.showWorkLog && workLogs && renderWorkLogSearchValue(range, worklogDuration, worklogCost, { user: u, label: null, isAbsence: false })}
                </td>
              );
            })}
          </tr>)
        }
      </>
    );
  }

  function getDefaultContract(user: Lite<UserEntity>) {
    return p.contracts[liteKey(user)] > 0 ? p.contracts[liteKey(user)] : 8
  }

  function renderRemainingTime() {
    var defaultAvailable = p.users.sum(u => getDefaultContract(u)) * 5;
    var defaultRemained = defaultAvailable - (defaultPlans?.sum(d => d.time ?? 0) ?? 0);
    return (
      <>
        <tr>
          <td >
            <div className="d-flex justify-content-between">
              <span>
                {renderChevron("RemainingTime")}
                <strong> {DayPlanEntity.nicePropertyName(a => a.remainingTime)} </strong></span>
            </div>
          </td>
          <td className="align-middle text-end" style={{ padding: "2px" }}>
            <div className="px-1"
              style={{
                backgroundColor: gradient.getColor(defaultAvailable && defaultRemained ? defaultRemained / defaultAvailable : 0).toString(),
                border: "1px solid black"
              }}>
              <strong>{format.format(toValueType(defaultRemained, p.users.length, 5))}</strong>
            </div>
          </td>

          {ranges.map(range => {

            var plans = getRangePlans(range).map(dp => clearAsNull(dp)).notNull();

            if (plans.length == 0)
              return <td key={range.start} className="align-middle" />;

            var val = plans.sum(p => p.remainingTime);
            var error = plans.some(p => p.remainingTime < 0);
            return (<td key={range.start} className="align-middle text-end" style={{ padding: "2px" }}>
              <div className="px-1"
                style={{
                  color: error ? 'red' : undefined,
                  backgroundColor: gradient.getColor(range.availableTime && val ? val / range.availableTime : 0).toString(),
                  border: "1px solid black"
                }}>
                <strong>{format.format(toValueType(val, p.users.length, range.workingDays))}</strong>
              </div>
            </td>);
          })}

        </tr>
        {showDetail['RemainingTime'] && listHasManyUsers && p.users.map(u => {
          var userDefaultAvailable = getDefaultContract(u) * 5;
          var userDefaultRemained = defaultAvailable - (defaultPlans?.filter(dp => is(dp.user, u)).sum(d => d.time) ?? 0);

          return (<tr key={u.id} className="table-light" >
            <td className="ps-5" >
              <div className="d-flex align-items-center"><SmallProfilePhoto user={u} className="me-2" /> {getToString(u)}</div>
            </td>
            <td className="align-middle text-end" style={{ padding: "2px" }}>
              <div className="px-1"
                style={{
                  backgroundColor: gradient.getColor(userDefaultAvailable && userDefaultRemained ? userDefaultRemained / userDefaultAvailable : 0).toString(),
                  border: "1px solid black"
                }}>
                <strong>{format.format(userDefaultRemained)}</strong>
              </div>
            </td>

            {ranges.map(range => {
              var plans = getRangePlans(range).map(dp => clearAsNull(dp)).notNull().filter(p => is(p.user, u));

              var val = plans.sum(p => p.remainingTime);
              var error = plans.some(p => p.remainingTime < 0);
              return (
                <td key={range.start} className="align-middle text-end" style={{ padding: "2px" }}>
                  <div className="px-1"
                    style={{
                      color: error ? 'red' : undefined,
                      backgroundColor: gradient.getColor(range.availableTime && val ? val / range.availableTime : 0).toString(),
                      border: "1px solid black"
                    }}>
                    <small>{format.format(toValueType(val, 1, range.workingDays))}</small>
                  </div>
                </td>);
            })}
          </tr>);
        })}
      </>
    );
  }

  return (
    <div className={classes("mt-3")} style={{ maxHeight: p.showFilter ? '75vh' : '85vh', overflow: 'auto' }} >
      {ranges && ranges.length > 0 &&
        <table className="table table-hover-soft fix-header-first-column" style={{ width: "initial" }}>
          <thead className="align-middle text-center" >
            <tr className="table-primary"  >
              <th style={{ minWidth: '250px' }} scope="col">{ProjectEntity.nicePluralName()}&nbsp;
                {!ProjectEntity.isLite(p.model.userOrGroup) && <a href="#" onClick={e => {
                  e.preventDefault();
                  addProjects().then(r => r && updateVersion())
                }}
                  style={{ marginLeft: "5px", color: "navy" }}>
                  <FontAwesomeIcon icon="circle-plus" />
                </a>}
              </th>
              <th scope="col" >{ResourcePlanMessage.TimePerWeek.niceToString()}</th>
              {ranges.map(range => {
                var caption =
                  viewType == ResourcePlanViewType.value('Daily') ? DateTime.fromISO(range.start).toFormat("EEE dd") :
                    viewType == ResourcePlanViewType.value('Weekly') ? `${DateTime.fromISO(range.start).toFormat("EEE dd.MM")} - ${DateTime.fromISO(range.end).toFormat("EEE dd.MM")}` :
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
            {renderAvailableTime()}
            {renderHolidayAndAbsences()}
            {renderProjects()}
            {renderOtherProjects()}
            {renderUpcomingProjects()}
            {renderRemainingTime()}
          </tbody>
        </table>}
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

async function getProjectSprintInfo(userOrGroup: Lite<UserEntity> | Lite<PlanningGroupEntity> | Lite<ProjectEntity> | null, group: PlanningGroupEntity | null | undefined): Promise<ProjectSprintInfo[] | null> {

  if (userOrGroup == null)
    return null;


  if (PlanningGroupEntity.isLite(userOrGroup) && group == null)
    return null;

  var labels = await Finder.getResultTableTyped(
    {
      queryName: LabelEntity,
      filterOptions: [
        UserEntity.isLite(userOrGroup) ?
          { token: LabelEntity.token(a => a.project).expression<UserEntity[]>("InvolvedUsers").any(), value: userOrGroup } :
          ProjectEntity.isLite(userOrGroup) ? { token: LabelEntity.token(a => a.project), value: userOrGroup } :
            { token: LabelEntity.token(a => a.project), operation: 'IsIn', value: group?.projects.map(p => p.element) ?? [] },
        { token: LabelEntity.token(a => a.entity.type?.kind), value: LabelKind.value("Iteration") },
        { token: LabelEntity.token(a => a.entity.sprintStart), operation: "DistinctTo", value: null },
        { token: LabelEntity.token(a => a.entity.sprintEnd), operation: "DistinctTo", value: null },
      ]
    },
    {
      project: LabelEntity.token(a => a.entity.project),
      sprintStart: LabelEntity.token(a => a.entity.sprintStart),
      sprintEnd: LabelEntity.token(a => a.entity.sprintEnd),
      label: LabelEntity.token(a => a.entity)
    });

  return labels.groupBy(a => ({
    proj: a.project,
    level: (getToString(a.label).match(/\\/g) || []).length
  }), p => p.proj.id!.toString() + "\\" + p.level)
    .map(gr => softCast<ProjectSprintInfo>({
      project: gr.key.proj,
      level: gr.key.level,
      sprints: gr.elements.map(r => softCast<SprintInfo>({
        sprintStart: r.sprintStart!,
        sprintEnd: r.sprintEnd!,
        label: r.label
      }))
        .orderBy(a => a.sprintStart)
    }));
}




export interface ProjectLabelInfo {
  project: Lite<ProjectEntity>;
  label: Lite<LabelEntity> | null;
  averageDailyRate?: number;
  startDate: string | null;
  endDate: string | null;
}

async function getProjectsAndLabels(users: Lite<UserEntity>[], group: PlanningGroupEntity | null | undefined, project: Lite<ProjectEntity> | null): Promise<ProjectLabelInfo[]> {

  const canSeeOrders = Navigator.isViewable(OrderPositionEntity);

  if (group || project) {

    const projects = Finder.getResultTableTyped(
      {
        queryName: ProjectEntity,
        filterOptions: [
          { token: ProjectEntity.token(a => a.state), value: ProjectState.value("Active") },
          { token: ProjectEntity.token(a => a.entity), operation: 'IsIn', value: project ? [project] : group!.projects.map(p => p.element) },
        ]
      },
      {
        project: ProjectEntity.token(a => a.entity),
        plannedStartDate: ProjectEntity.token(a => a.entity.plannedStartDate),
        plannedEndDate: ProjectEntity.token(a => a.entity.plannedEndDate),
        averageDailyRate: canSeeOrders ? ProjectEntity.token(a => a.entity.averageDailyRate) : undefined
      });

    const labels = Finder.getResultTableTyped(
      {
        queryName: LabelEntity,
        filterOptions: [
          { token: LabelEntity.token(a => a.project), operation: 'IsIn', value: project ? [project] : group!.projects.map(p => p.element) },
          { token: LabelEntity.token(a => a.entity.forPlanning), value: true },
          { token: LabelEntity.token(a => a.entity.state), value: LabelState.value("Active") },
        ]
      },
      {
        label: LabelEntity.token(a => a.entity),
        project: LabelEntity.token(a => a.entity.project),
        averageDailyRate: canSeeOrders ? LabelEntity.token(a => a.entity.project.entity?.averageDailyRate) : undefined
      });

    var projectsInfo = (await projects).map<ProjectLabelInfo>(row => ({ project: row.project, startDate: row.plannedStartDate, endDate: row.plannedEndDate, averageDailyRate: row.averageDailyRate ?? 0, label: null }));
    var projectLabel = (await labels).map<ProjectLabelInfo>(row => ({ project: row.project, label: row.label, startDate: null, endDate: null, averageDailyRate: row.averageDailyRate ?? 0 }));

    return [...projectsInfo, ...projectLabel].orderBy(a => getToString(a.label)).orderBy(a => getToString(a.project));
  }
  else {
    const projects = Finder.getResultTableTyped({
      queryName: ProjectEntity,
      filterOptions: [
        { token: ProjectEntity.token(a => a.state), value: ProjectState.value("Active") },
        { token: ProjectEntity.token(a => a.entity).expression<UserEntity[]>("InvolvedUsers").any(), value: users.first() },
      ]
    },
      {
        project: ProjectEntity.token(a => a.entity),
        plannedStartDate: ProjectEntity.token(a => a.entity.plannedStartDate),
        plannedEndDate: ProjectEntity.token(a => a.entity.plannedEndDate),
        averageDailyRate: canSeeOrders ? ProjectEntity.token(a => a.entity.averageDailyRate) : undefined
      });


    const labels = Finder.getResultTableTyped(
      {
        queryName: LabelEntity,
        filterOptions: [
          { token: LabelEntity.token(a => a.project).expression<UserEntity[]>("InvolvedUsers").any(), value: users.first() },
          { token: LabelEntity.token(a => a.entity.forPlanning), value: true },
          { token: LabelEntity.token(a => a.entity.state), value: LabelState.value("Active") },
        ]
      },
      {
        label: LabelEntity.token(a => a.entity),
        project: LabelEntity.token(a => a.entity.project),
        averageDailyRate: canSeeOrders ? LabelEntity.token(a => a.entity.project.entity?.averageDailyRate) : undefined
      });

    var projectsInfo = (await projects).map<ProjectLabelInfo>(row => ({ project: row.project, startDate: row.plannedStartDate, endDate: row.plannedEndDate, averageDailyRate: row.averageDailyRate ?? 0, label: null }));
    var projectLabel = (await labels).map<ProjectLabelInfo>(row => ({ project: row.project, label: row.label, startDate: null, endDate: null, averageDailyRate: row.averageDailyRate ?? 0 }));

    return [...projectsInfo, ...projectLabel].orderBy(a => getToString(a.label)).orderBy(a => getToString(a.project));
  }
}


export interface WorklogInfo {
  date: string;
  user: Lite<UserEntity>,
  project: Lite<ProjectEntity>;
  isAbsence: boolean;
  label?: Lite<LabelEntity>;
  duration: number;
  cost: number
}

async function getWorkLogs(users: Lite<UserEntity>[], startDate: string, endDate: string, getCost: boolean): Promise<{ [date: string]: WorklogInfo[] }> {

  var rows = Finder.getResultTable({
    queryName: WorkLogEntity,
    includeDefaultFilters: false,
    filterOptions: [
      {
        token: WorkLogEntity.token(a => a.user),
        operation: 'IsIn',
        value: [...users]
      },
      { token: WorkLogEntity.token(a => a.date), operation: "GreaterThanOrEqual", value: startDate },
      { token: WorkLogEntity.token(a => a.date), operation: "LessThanOrEqual", value: endDate },
    ],
    groupResults: true,
    columnOptionsMode: "ReplaceAll",
    columnOptions: [
      { token: WorkLogEntity.token(a => a.date) },
      { token: WorkLogEntity.token(a => a.user) },
      { token: WorkLogEntity.token(a => a.task.entity!.project) },
      { token: WorkLogEntity.token(a => a.task.entity!.avoidConsecutiveWorkLimit) },
      { token: WorkLogEntity.token(a => a.duration).sum() },
      getCost ? { token: WorkLogEntity.token(a => a.entity).expression("Cost").sum() } : undefined,
    ],
  });

  var rowsLabel = Finder.getResultTable({
    queryName: WorkLogEntity,
    includeDefaultFilters: false,
    filterOptions: [
      {
        token: WorkLogEntity.token(a => a.user),
        operation: 'IsIn',
        value: [...users]
      },
      { token: WorkLogEntity.token(a => a.date), operation: "GreaterThanOrEqual", value: startDate },
      { token: WorkLogEntity.token(a => a.date), operation: "LessThanOrEqual", value: endDate },
      { token: WorkLogEntity.token(a => a.task.entity!.labels).element().append(l => l.forPlanning), value: true },
    ],
    groupResults: true,
    columnOptionsMode: "ReplaceAll",
    columnOptions: [
      { token: WorkLogEntity.token(a => a.date) },
      { token: WorkLogEntity.token(a => a.user) },
      { token: WorkLogEntity.token(a => a.task.entity!.project) },
      { token: WorkLogEntity.token(a => a.task.entity!.labels).element() },
      { token: WorkLogEntity.token(a => a.duration).sum() },
      getCost ? { token: WorkLogEntity.token(a => a.entity).expression("Cost").sum() } : undefined,
    ],
  });

  var simple = (await rows).rows.map<WorklogInfo>(r => ({
    date: r.columns[0],
    user: r.columns[1],
    project: r.columns[2],
    isAbsence: r.columns[3],
    duration: r.columns[4],
    cost: getCost ? r.columns[5] : 0
  }));

  var withLabel = (await rowsLabel).rows.map<WorklogInfo>(r => ({
    date: r.columns[0],
    user: r.columns[1],
    project: r.columns[2],
    isAbsence: false,
    label: r.columns[3],
    duration: r.columns[4],
    cost: getCost ? r.columns[5] : 0
  }));

  for (var d of withLabel) {
    var s = simple.single(a => a.date == d.date && is(a.project, d.project) && is(a.user, d.user) && a.isAbsence == d.isAbsence);
    s.duration -= d.duration;
    if (getCost)
      s.cost -= d.cost;
  }
  return [...simple, ...withLabel].groupToObject(wi => wi.date);
}


async function getContracts(users: Lite<UserEntity>[]): Promise<{ [userKey: string]: number }> {
  var rows = Finder.getResultTable({
    queryName: UserEntity,
    filterOptions: [
      {
        token: UserEntity.token(a => a.entity),
        operation: 'IsIn',
        value: [...users]
      },
    ],
    columnOptionsMode: "ReplaceAll",
    columnOptions: [
      { token: UserEntity.token(a => a.entity).mixin(UserWorkLogMixin).append(u => u.contract?.entity?.averageWorkDay) },
    ],
  });
  var result = (await rows).rows.toObject(r => liteKey(r.entity!), r => r.columns[0]);
  return result;
}

function getDefaultPlans(users: Lite<UserEntity>[]): Promise<DefaultWeeklyProjectPlanEntity[]> {
  var defaultPlans = Finder.fetchEntities({
    queryName: DefaultWeeklyProjectPlanEntity,
    filterOptions: [
      { token: DefaultWeeklyProjectPlanEntity.token(a => a.user), operation: 'IsIn', value: users },
      { token: DefaultWeeklyProjectPlanEntity.token(a => a.project.entity?.state), value: ProjectState.value('Active') },
    ]
  });
  return defaultPlans;
}

function recalculateRemaining(p: DayPlanEntity) {
  p.remainingTime = p.availableTime - (p.isHolidayFromCalendar ? p.availableTime : 0) - (p.outlookAbsenceTime ?? 0) - (p.otherAbsenceTime ?? 0)
    - p.projectPlans.sum(a => a.element.time) - (p.upcomingProjectsTime ?? 0);
  p.modified = true;
}

function clear(p: DayPlanEntity | undefined | null) {
  if (p) {
    p.availableTime = 0;
    p.remainingTime = 0;
    p.projectPlans.clear();
  }
}

function clearAsNull(p: DayPlanEntity | undefined | null): DayPlanEntity | undefined | null {
  if (p == null)
    return null;
  if (p.availableTime == 0 && p.projectPlans.length == 0)
    return null;

  return p;
}


function getModelFromSearch(search: string): ResourcePlanModel {

  var p = QueryString.parse(search);

  var viewType = window.localStorage.getItem("PlanningViewType");
  var valueType = window.localStorage.getItem("PlanningValueType");
  var showWorkLog = window.localStorage.getItem("PlanningShowWorkLog");
  var showForecast = window.localStorage.getItem("PlanningShowForecast");

  var model = ResourcePlanModel.New({
    startDate: p.startDate ?? DateTime.now().startOf("month").plus({ month: -1 }).toISODate()!,
    endDate: p.endDate ?? DateTime.now().endOf("month").toISODate()!,
    viewType: p.viewType as ResourcePlanViewType ?? (viewType || "Monthly"),
    valueType: p.valueType as ResourcePlanValueType ?? (valueType || "TotalHours"),
    showWorkLog: p.showWorkLog != null ? Boolean(p.showWorkLog == "true") : Boolean(showWorkLog),
    showForecast: p.showForecast != null ? Boolean(p.showForecast == "true") : Boolean(showForecast),
    userOrGroup: p.userOrGroup ? parseLite(p.userOrGroup) : PlanningGroupEntity.tryTypeInfo() == null ? toLite(AuthClient.currentUser()) : undefined,
  });

  return model;
}

function getSearchFromModel(model: ResourcePlanModel): string {
  return QueryString.stringify({
    startDate: model.startDate,
    endDate: model.endDate,
    userOrGroup: model.userOrGroup && liteKey(model.userOrGroup),
    viewType: model.viewType,
    valueType: model.valueType,
    showWorkLog: model.showWorkLog ? "true" : "false",
    showForecast: model.showForecast ? "true" : "false",
  });
}

function round2(n: number) {
  return Math.round(n * 100) / 100;
}
