import { DateTime, Interval } from 'luxon'
import * as React from 'react'
import { useLocation } from 'react-router'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { TypeContext, AutoLine, EntityLine, EnumLine, OptionItem, CheckboxLine, DateTimeLine } from '@framework/Lines'
import { useAPI, useAPIWithReload, useForceUpdate } from '@framework/Hooks'
import {
  DayPlanEntity, ProjectPlanEmbedded, ResourcePlanModel, ResourcePlanMessage,
  ResourcePlanValueType, ResourcePlanViewType, ResourcePlanRequest, DefaultWeeklyProjectPlanEntity, DefaultWeeklyProjectPlanOperation,
  AbsenceOverviewModel} from '../Meros.Planning'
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

export default function AbsenceOverviewPage(): React.JSX.Element {
  const forceUpdate = useForceUpdate();
  const location = useLocation();
  var model = React.useMemo(() => {
    return AbsenceOverviewModel.New({ startDate: DateTime.now().toISODate()!, endDate: DateTime.now().plus({ month: 1 }).toISODate()! });
  }, []);

  const [showFilter, setShowFilter] = React.useState(true);

  Navigator.useFillToString(model.userOrGroupOrProject);

  var ctx = TypeContext.root(model).subCtx({ formGroupStyle: 'Basic' });

  const users = useAPI(() => {
    if (!model.userOrGroupOrProject)
      return Promise.resolve(null);

    if (UserEntity.isLite(model.userOrGroupOrProject))
      return [model.userOrGroupOrProject as Lite<UserEntity>];

    if (PlanningGroupEntity.isLite(model.userOrGroupOrProject)) {
      return Navigator.API.fetch<PlanningGroupEntity>(model.userOrGroupOrProject).then(g => g.users.map(ml => ml.element))
    }

    if (ProjectEntity.isLite(model.userOrGroupOrProject)) {
      return Finder.getResultTableTyped({
        queryName: ProjectMemberEntity, filterOptions: [
          { token: ProjectMemberEntity.token(pm => pm.project), value: model.userOrGroupOrProject },
          { token: ProjectMemberEntity.token(pm => pm.entity.deleted), operation: 'DistinctTo', value: true },
        ]
      }, { user: ProjectMemberEntity.token(m => m.user) }).then(list => list.map(l => l.user));
    }
  }, [model.userOrGroupOrProject], { avoidReset: true });

  const dayPlans = useAPI(() => model.userOrGroupOrProject == null ? Promise.resolve(null) :
    PlanningClient.API.usersPlans(ResourcePlanRequest.New({ userOrGroup: model.userOrGroupOrProject, startDate: model.startDate, endDate: model.endDate })),
    [model.userOrGroupOrProject, model.startDate, model.endDate], { avoidReset: true });

  const canDecreaseRangeEnd = Interval.fromDateTimes(DateTime.fromISO(model.startDate), DateTime.fromISO(model.endDate)).length('day') > 1;

  const canDecreaseRangeStart = Interval.fromDateTimes(DateTime.fromISO(model.startDate), DateTime.fromISO(model.endDate)).length('day') > 1;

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
      {showFilter && <h3 className="my-2" style={{ color: "#373a3c" }}>{ResourcePlanMessage.AbsenceOverview.niceToString()}</h3>}
      {showFilter && <div className="row ">
        <div className="col-sm-2">
          <AutoFocus>
            <EntityLine ctx={ctx.subCtx(m => m.userOrGroupOrProject)} readOnly={!PlanningGroupEntity.tryTypeInfo()} onChange={forceUpdate} />
          </AutoFocus>
        </div>
        <div className="col-sm-2">
          <div className="d-flex align-items-end">
            <a className="me-1" href="#" onClick={e => {
              e.preventDefault();
              model.startDate = DateTime.fromISO(model.startDate).minus({ day: 1 }).toISODate()!;
              forceUpdate();
            }} style={arrowStyle(true)}>
              <FontAwesomeIcon icon="circle-arrow-left" />
            </a>

            <DateTimeLine ctx={ctx.subCtx(m => m.startDate)} calendarAlignEnd onChange={forceUpdate} />
            <a href="#" onClick={e => {
              e.preventDefault();
              model.startDate = DateTime.fromISO(model.startDate).plus({ day: 1 }).toISODate()!;
              forceUpdate();
            }} style={arrowStyle(canDecreaseRangeStart)}>
              <FontAwesomeIcon icon="circle-arrow-right" />
            </a>
          </div>
        </div>
        <div className="col-sm-2">
          <div className="d-flex align-items-end">
            <a className="me-1" href="#" onClick={e => {
              e.preventDefault();
              model.endDate = DateTime.fromISO(model.endDate).minus({ day: 1 }).toISODate()!;
              forceUpdate();
            }} style={arrowStyle(canDecreaseRangeEnd)}>
              <FontAwesomeIcon icon="circle-arrow-left" />
            </a>
            <DateTimeLine ctx={ctx.subCtx(m => m.endDate)} calendarAlignEnd onChange={forceUpdate} />
            <a href="#" onClick={e => {
              e.preventDefault();
              model.endDate = DateTime.fromISO(model.endDate).plus({ day: 1 }).toISODate()!;
              forceUpdate();
            }} style={arrowStyle(true)}>
              <FontAwesomeIcon icon="circle-arrow-right" />
            </a>
          </div>
        </div>
      </div>}
      {dayPlans && <div className="my-2">
        <a style={{ float: 'right' }} href="#" onClick={e => { e.preventDefault(); setShowFilter(!showFilter); }} >
          <FontAwesomeIcon icon={showFilter ? "chevron-circle-up" : "chevron-circle-down"} title={showFilter ? ResourcePlanMessage.HideFilter.niceToString() : ResourcePlanMessage.ShowFilter.niceToString()} />
        </a>
      </div>}
      {dayPlans && users && <AbsenceOverview
        model={model}
        dayPlans={dayPlans}
        users={users}
        showFilter={showFilter}
      />}
    </div>
  );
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

function AbsenceOverview(p: {
  model: AbsenceOverviewModel,
  dayPlans: DayPlanEntity[],
  users: Lite<UserEntity>[],
  showFilter: boolean;
}) {
  const days = allDays(p.model.startDate, p.model.endDate);

  function getAbsenceDayBackground(plan: DayPlanEntity | null) {
    if (!plan)
      return undefined;
    return plan.isHolidayFromCalendar || plan.outlookAbsenceTime > 0 || plan.otherAbsenceTime > 0 ? '#ffb6c180' : undefined;
  }

  return (
    <div className={classes("mt-3")} style={{ maxHeight: p.showFilter ? '75vh' : '85vh', overflow: 'auto' }} >
      {days && days.length > 0 &&
        <table className="table fix-header-first-column" style={{ width: "initial" }}>
          <thead className="align-middle text-center" >
            <tr className="table-primary"  >
              <th style={{ minWidth: '250px' }} scope="col">{UserEntity.nicePluralName()}</th>
              {days.map(day => {
                var date = DateTime.fromISO(day);
                return (
                  <th key={day} className={classes(date.weekday >= 6 && "bg-light")} style={{ maxWidth: '150px!important' }} scope="col">{date.toFormat("EEE dd")}</th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {p.users.orderBy(u => getToString(u)).map(u => {
              return (<tr key={u.id} className="table-light">
                <td className="ps-5" >
                  <div className="d-flex align-items-center"><SmallProfilePhoto user={u} className="me-2" /> {getToString(u)}</div>
                </td>

                {days.map(day => {
                  var userPlan = p.dayPlans.singleOrNull(pl => is(pl.user, u) && pl.date == day);
                  return (<td key={day} className="align-middle" style={{ padding: '2px', backgroundColor: getAbsenceDayBackground(userPlan) }} ></td>)
                })}
              </tr>);
            })
            }
          </tbody>
        </table>}
    </div>
  );
}
