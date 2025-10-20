import { DateTime, Interval } from 'luxon'
import * as React from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { TypeContext, EntityLine, DateTimeLine, EnumLine, EntityCombo } from '@framework/Lines'
import { useAPI, useForceUpdate, useVersion } from '@framework/Hooks'
import {
  DayPlanEntity, ResourcePlanMessage,
  ResourcePlanRequest,
  AbsenceOverviewModel,
  AbsenceTimeEntity,
  AbsenceTimeState
} from '../Meros.Planning'
import { UserEntity, UserState } from '@extensions/Signum.Authorization/Signum.Authorization'
import { getToString, is, JavascriptMessage, Lite, liteKey, parseLite, SearchMessage } from '@framework/Signum.Entities'
import { Navigator } from '@framework/Navigator'
import { Finder } from '@framework/Finder'
import { Constructor } from '@framework/Constructor'
import { classes } from '@framework/Globals'
import { SearchValueLine } from '@framework/Search'
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient'
import "./Planning.css"
import { AutoFocus } from '@framework/Components/AutoFocus'
import { SmallProfilePhoto } from '@extensions/Signum.Authorization/Templates/ProfilePhoto'
import { PlanningClient, UserAbsence } from '../PlanningClient'
import { AccessibleTable } from '../../../Framework/Signum/React/Basics/AccessibleTable'

export default function AbsenceOverviewPage(): React.JSX.Element | string {
  const forceUpdate = useForceUpdate();
  var model = React.useMemo(() => {
    return AbsenceOverviewModel.New({ startDate: DateTime.now().toISODate()!, endDate: DateTime.now().plus({ month: 1 }).toISODate()! });
  }, []);

  const [absenceVersion, updateAbsenceVersion] = useVersion();

  const [showFilter, setShowFilter] = React.useState(true);

  var ctx = TypeContext.root(model).subCtx({ formGroupStyle: 'Basic' });

  const canDecreaseRangeEnd = Interval.fromDateTimes(DateTime.fromISO(model.startDate), DateTime.fromISO(model.endDate)).length('day') > 1;

  const canDecreaseRangeStart = Interval.fromDateTimes(DateTime.fromISO(model.startDate), DateTime.fromISO(model.endDate)).length('day') > 1;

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

  return (
    <div>
      {showFilter && <h3 className="my-2"><span className="display-6">{ResourcePlanMessage.AbsenceOverview.niceToString()}</span></h3>}
      {showFilter && <div className="row ">
        <div className="col-sm-2">
          <AutoFocus>
            <EntityLine ctx={ctx.subCtx(m => m.user)} onChange={forceUpdate} create={false} />
          </AutoFocus>
        </div>
        <div className="col-sm-2">
          <EntityLine ctx={ctx.subCtx(m => m.userGroup)} create={false} onChange={forceUpdate} />
        </div>
        <div className="col-sm-2">
          <EntityLine ctx={ctx.subCtx(m => m.project)} create={false} onChange={forceUpdate} />
        </div>
        <div className="col-sm-2">
          <EntityCombo ctx={ctx.subCtx(m => m.organizationalUnit)} onChange={forceUpdate} />
        </div>
        <div className="col-sm-2">
          <EntityLine ctx={ctx.subCtx(m => m.practice)} create={false} onChange={forceUpdate} />
        </div>
      </div>}
      {showFilter && <div className="row ">
        <div className="col-sm-2">
          <div className="d-flex align-items-end">
            <a className="me-1"
              href="#"
              role="button"
              tabIndex={0}
              onClick={e => {
              e.preventDefault();
              model.startDate = DateTime.fromISO(model.startDate).minus({ day: 1 }).toISODate()!;
              forceUpdate();
            }} style={arrowStyle(true)}>
              <FontAwesomeIcon aria-hidden={true} icon="circle-arrow-left" />
            </a>

            <DateTimeLine ctx={ctx.subCtx(m => m.startDate)} onChange={forceUpdate} />
            <a href="#"
              role="button"
              tabIndex={0}
              onClick={e => {
              e.preventDefault();
              model.startDate = DateTime.fromISO(model.startDate).plus({ day: 1 }).toISODate()!;
              forceUpdate();
            }} style={arrowStyle(canDecreaseRangeStart)}>
              <FontAwesomeIcon aria-hidden={true} icon="circle-arrow-right" />
            </a>
          </div>
        </div>
        <div className="col-sm-2">
          <div className="d-flex align-items-end">
            <a className="me-1"
              href="#"
              role="button"
              tabIndex={0}
              onClick={e => {
              e.preventDefault();
              model.endDate = DateTime.fromISO(model.endDate).minus({ day: 1 }).toISODate()!;
              forceUpdate();
            }} style={arrowStyle(canDecreaseRangeEnd)}>
              <FontAwesomeIcon aria-hidden={true} icon="circle-arrow-left" />
            </a>
            <DateTimeLine ctx={ctx.subCtx(m => m.endDate)} calendarAlignEnd onChange={forceUpdate} />
            <a href="#"
              role="button"
              tabIndex={0}
              onClick={e => {
              e.preventDefault();
              model.endDate = DateTime.fromISO(model.endDate).plus({ day: 1 }).toISODate()!;
              forceUpdate();
            }} style={arrowStyle(true)}>
              <FontAwesomeIcon aria-hidden={true} icon="circle-arrow-right" />
            </a>
          </div>
        </div>
        <div className="col-sm-4">
          <SearchValueLine ctx={ctx}
            onValueChanged={updateAbsenceVersion}            
            isLink
            extraButtons={e => <button className='btn btn-sm btn-primary ms-2'
              onClick={async e => {
                e.preventDefault();
                var nat = await Constructor.construct<AbsenceTimeEntity>(AbsenceTimeEntity);
                if (nat)
                  Navigator.view(nat);
              }}
            >
              <FontAwesomeIcon aria-hidden={true} icon='plus' className='me-1' />
              {SearchMessage.Create.niceToString()}
            </button>}
            findOptions={{
              queryName: AbsenceTimeEntity,
              filterOptions: [],
              includeDefaultFilters: true,
            }}
          />
        </div>
      </div>}
      {<div className="my-2">
        <a style={{ float: 'right' }}
          href="#"
          role="button"
          tabIndex={0}
          onClick={e => { e.preventDefault(); setShowFilter(!showFilter); }}
          title={showFilter ? ResourcePlanMessage.HideFilter.niceToString() : ResourcePlanMessage.ShowFilter.niceToString()}>
          <FontAwesomeIcon aria-hidden={true} icon={showFilter ? "chevron-circle-up" : "chevron-circle-down"}  />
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

  const usersAbsences = useAPI(() => model.user == null && model.userGroup == null && model.project == null && model.organizationalUnit == null && model.practice == null ? Promise.resolve(null) :
    PlanningClient.API.usersAbsences(model),
    [model.user, model.userGroup, model.project, model.organizationalUnit, model.practice, model.startDate, model.endDate, p.absenceVersion], { avoidReset: true });

  const users = useAPI(() => usersAbsences && Finder.fetchLites({
    queryName: UserEntity,
    filterOptions: [{ token: UserEntity.token(u => u.entity), operation: 'IsIn', value: Object.keys(usersAbsences).map(key => parseLite(key)) }]
  }), [usersAbsences]);

  if (absences === undefined || usersAbsences === undefined || users === undefined)
    return JavascriptMessage.loading.niceToString();

  function getAbsenceDayBackground(userAbsence: UserAbsence | null) {
    if (!userAbsence)
      return undefined;
    debugger;
    return userAbsence.isFullDay ? '#ffb6c180' : '#ffa50091';
  }

  return (
    <div className={classes("mt-3")} style={{ maxHeight: p.showFilter ? '75vh' : '85vh', overflow: 'auto' }} >
      {usersAbsences && users && days && days.length > 0 &&
        <AccessibleTable
          caption={ResourcePlanMessage.AbsenceOverview.niceToString()}
          className="table fix-header-first-column"
          style={{ width: "initial" }}
          multiselectable={false}>
          <thead className="align-middle text-center" >
              <tr>
                <th style={{ minWidth: '250px' }}>{UserEntity.nicePluralName()}</th>
                  {days.map(day => {
                    var date = DateTime.fromISO(day);
                    return (
                      <th key={day} className={classes(date.weekday >= 6 && "bg-body-tertiary")} style={{ maxWidth: '150px!important' }}>{date.toFormat("EEE dd.MM")}</th>
                    );
                  })}
                </tr>
            </thead>
          <tbody>
              {users.map(u => {
                return (
                  <tr key={u.id}>
                    <td className="ps-5" >
                      <div className="d-flex align-items-center"><SmallProfilePhoto user={u} className="me-2" /> {getToString(u)}</div>
                    </td>

                    {days.map(day => {
                      var userAbsence = usersAbsences[liteKey(u)]?.firstOrNull(ua => ua.date == day);
                      return (
                        <td key={day} className="align-middle text-center" style={{ padding: '2px', backgroundColor: getAbsenceDayBackground(userAbsence) }} >
                          {is(user, user) && absences?.some(a => a.startDate <= day && a.endDate >= day) && <FontAwesomeIcon aria-hidden={true} icon="envelope" />}
                        </td>)
                    })}
                </tr>);
              })}
          </tbody>
      </AccessibleTable>}
    </div>
  );
}
