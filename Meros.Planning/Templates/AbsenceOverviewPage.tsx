import { DateTime, Interval } from 'luxon'
import * as React from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { TypeContext, EntityLine, DateTimeLine } from '@framework/Lines'
import { useAPI, useForceUpdate, useVersion } from '@framework/Hooks'
import {
  DayPlanEntity, ResourcePlanMessage,
  ResourcePlanRequest,
  AbsenceOverviewModel,
  AbsenceTimeEntity,
  AbsenceTimeState
} from '../Meros.Planning'
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization'
import { getToString, is, JavascriptMessage, Lite, SearchMessage } from '@framework/Signum.Entities'
import { Navigator } from '@framework/Navigator'
import { Finder } from '@framework/Finder'
import { Constructor } from '@framework/Constructor'
import { classes } from '@framework/Globals'
import { SearchValueLine } from '@framework/Search'
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient'
import "./Planning.css"
import { AutoFocus } from '@framework/Components/AutoFocus'
import { SmallProfilePhoto } from '@extensions/Signum.Authorization/Templates/ProfilePhoto'
import { PlanningClient } from '../PlanningClient'
import { ProjectEntity, ProjectMemberEntity, PlanningGroupEntity } from '../../Meros.Project/Meros.Project'

export default function AbsenceOverviewPage(): React.JSX.Element | string {
  const forceUpdate = useForceUpdate();
  var model = React.useMemo(() => {
    return AbsenceOverviewModel.New({ startDate: DateTime.now().toISODate()!, endDate: DateTime.now().plus({ month: 1 }).toISODate()! });
  }, []);

  const [absenceVersion, updateAbsenceVersion] = useVersion();

  const [showFilter, setShowFilter] = React.useState(true);

  Navigator.useFillToString(model.userOrGroupOrProject);

  var ctx = TypeContext.root(model).subCtx({ formGroupStyle: 'Basic' });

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
        <div className="col-sm-2">
          <SearchValueLine ctx={ctx}
            onValueChanged={updateAbsenceVersion}
            create
            isLink
            findOptions={{
              queryName: AbsenceTimeEntity,
              filterOptions: [],
              includeDefaultFilters: true,
            }}
          />
        </div>
        <div className="col-sm-4 text-end">
          <button className='btn btn-sm btn-primary'
            onClick={async e => {
              e.preventDefault();
              var nat = await Constructor.construct<AbsenceTimeEntity>(AbsenceTimeEntity);
              if(nat)
                Navigator.view(nat);
            }}
          >
            <FontAwesomeIcon icon='plus' className='me-1' />
            {SearchMessage.CreateNew0_G.niceToString(AbsenceTimeEntity.niceName())}
          </button>
        </div>
      </div>}
      {<div className="my-2">
        <a style={{ float: 'right' }} href="#" onClick={e => { e.preventDefault(); setShowFilter(!showFilter); }} >
          <FontAwesomeIcon icon={showFilter ? "chevron-circle-up" : "chevron-circle-down"} title={showFilter ? ResourcePlanMessage.HideFilter.niceToString() : ResourcePlanMessage.ShowFilter.niceToString()} />
        </a>
      </div>}
      {<AbsenceOverview
        model={model}
        showFilter={showFilter}
        absenceVersion={absenceVersion}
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
  showFilter: boolean;
  absenceVersion: number
}) {
  const days = allDays(p.model.startDate, p.model.endDate);
  const model = p.model;
  const user = AuthClient.currentUser();

  const absences = Finder.useResultTableTyped({
    queryName: AbsenceTimeEntity,
    filterOptions: [
      { token: AbsenceTimeEntity.token(a => a.user), value: user },
      { token: AbsenceTimeEntity.token(a => a.endDate), operation: 'GreaterThanOrEqual', value: model.startDate },
      { token: AbsenceTimeEntity.token(a => a.startDate), operation: 'LessThanOrEqual', value: model.endDate },
      { token: AbsenceTimeEntity.token(a => a.state), value: AbsenceTimeState.value('Sent') },
    ]
  }, {
    startDate: AbsenceTimeEntity.token(a => a.startDate),
    endDate: AbsenceTimeEntity.token(a => a.startDate),
  }, [model.startDate, model.endDate, p.absenceVersion], { avoidReset: true });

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
    [model.userOrGroupOrProject, model.startDate, model.endDate, p.absenceVersion], { avoidReset: true });

  if (absences === undefined || users === undefined || dayPlans === undefined)
    return JavascriptMessage.loading.niceToString();

  function getAbsenceDayBackground(plan: DayPlanEntity | null) {
    if (!plan)
      return undefined;
    return plan.isHolidayFromCalendar || plan.outlookAbsenceTime > 0 || plan.otherAbsenceTime > 0 ? '#ffb6c180' : undefined;
  }

  return (
    <div className={classes("mt-3")} style={{ maxHeight: p.showFilter ? '75vh' : '85vh', overflow: 'auto' }} >
      {users && days && days.length > 0 &&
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
            {users.orderBy(u => getToString(u)).map(u => {
              return (<tr key={u.id} className="table-light">
                <td className="ps-5" >
                  <div className="d-flex align-items-center"><SmallProfilePhoto user={u} className="me-2" /> {getToString(u)}</div>
                </td>

                {dayPlans && days.map(day => {
                  var userPlan = dayPlans.singleOrNull(pl => is(pl.user, u) && pl.date == day);
                  return (
                    <td key={day} className="align-middle text-center" style={{ padding: '2px', backgroundColor: getAbsenceDayBackground(userPlan) }} >
                      {is(u, user) && absences?.some(a => a.startDate <= day && a.endDate >= day) && <FontAwesomeIcon icon="envelope" />}
                    </td>
                  )
                })}
              </tr>);
            })
            }
          </tbody>
        </table>}
    </div>
  );
}
