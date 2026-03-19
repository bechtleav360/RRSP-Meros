import { DateTime, WeekdayNumbers } from 'luxon'
import * as React from 'react'
import { useParams } from 'react-router-dom'
import { TypeContext, AutoLine, EntityLine, DateTimeLine } from '@framework/Lines'
import { SearchControl, FilterOperation, OrderType, SearchControlHandler } from '@framework/Search'
import { useForceUpdate, useAPIWithReload, useAPI } from '@framework/Hooks'
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient'
import { Finder } from '@framework/Finder'
import { is, SearchMessage, toLite } from '@framework/Signum.Entities'
import { getTypeInfo, newLite, toNumberFormat } from '@framework/Reflection'
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization'
import { AuthAdminClient } from '@extensions/Signum.Authorization/AuthAdminClient'
import './calendar.css'
import { classes } from '@framework/Globals'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { Constructor } from '@framework/Constructor'
import { Operations } from '@framework/Operations'
import { Navigator } from '@framework/Navigator'
import * as AppContext from '@framework/AppContext'
import { hoursToDuration } from '../Templates/DurationLine'
import { renderWorkLocationIcon } from '../Templates/WorkLog'
import { CalendarModelEntiy, WorkLocationLogEntity, WorkLocationLogOperation, WorkLocationLogMessage, WorkLogEntity, WorkLogMessage, UserDayStateEntity, UserDayStateOperation, DayLogWarning, WorklogPermission, WorkLocation, WorkLogState, UserWorkLogMixin, WorkLogUserOperation } from '../Meros.WorkLogs'
import { WorkLogsClient, RenderWorkLogState, getOrderPositionTypeToColor } from '../WorkLogsClient'
import { BillingDocumentEntity } from '../Documents/Meros.WorkLogs.Documents'
import { OrderProjectEntity } from '../../Meros.Project/Orders/Meros.Project.Orders'
import { isPermissionAuthorized } from '@framework/AppContext'
import MessageModal from '@framework/Modals/MessageModal'
import { LinkButton } from '@framework/Basics/LinkButton'

function startDateCalendar(month: DateTime) {
  return month.startOf('month').set({ weekday: 1 /*this monday*/ });
}

function endDateCalendar(month: DateTime) {
  return month.endOf('month').plus({ 'week': 1 }).set({ weekday: 1 /*next monday*/ });
}


export default function CalendarPage(): React.JSX.Element {
  const params = useParams() as { userId: string | undefined, date: string | undefined };
  var url = params;
  const forceUpdate = useForceUpdate();

  const [progressbarMode, setProgressbarMode] = React.useState(Boolean(window.localStorage.getItem("CP_Progressbar")) ?? false);

  function changeDate(m: CalendarModelEntiy, currentMonth: DateTime) {

    m.currentMonth = currentMonth.toISODate()!;
    m.startDate = startDateCalendar(currentMonth).toISODate()!;
    m.endDate = endDateCalendar(currentMonth).toISODate()!;

    forceUpdate();
  }

  var model = React.useMemo(() => {
    var newModel = CalendarModelEntiy.New({
      user: url.userId ? newLite(UserEntity, url.userId) : toLite(AuthClient.currentUser()),
    });
    changeDate(newModel, url.date ? DateTime.fromISO(url.date) : DateTime.local().startOf('month'));
    return newModel;

  }, [url.userId, url.date]);

  React.useEffect(() => {
    if (model.user && model.user.model == null) {
      Navigator.API.fillLiteModels(model.user)
        .then(forceUpdate);
    }
  }, [model.user]);

  React.useEffect(() => {
    if (model.startDate != null && model.user != null) {
      var date = model.currentMonth;
      if (date != url.date || model.user.id != url.userId)
        AppContext.navigate(`/calendar/${model.user.id}/${date}`, { replace: true });
    }
  }, [model.currentMonth, model.user]);

  var ctx = TypeContext.root(model);

  var [workingLogs, reloadWL] = useAPIWithReload(signal => WorkLogsClient.API.workLogs(model), [model.startDate, model.endDate, model.user], { avoidReset: true });
  var [workLocationLogs, reloadWLL] = useAPIWithReload(signal => WorkLogsClient.API.workLocationLogs(model), [model.startDate, model.endDate, model.user], { avoidReset: true });
  var [typeHours, reloadTH] = useAPIWithReload(signal => WorkLogsClient.API.getTypeHours(model), [model.startDate, model.endDate, model.user], { avoidReset: true });
  var [dayStates, reloadDS] = useAPIWithReload(signal => WorkLogsClient.API.dayStates(model), [model.startDate, model.endDate, model.user], { avoidReset: true });
  const hasRejectedWorkLogs = Finder.useInDB(model.user, UserEntity.token(u => u.entity).expression<boolean>("HasRejectedWorkLogs"), [model.user]);

  function fetchUser(orderType: OrderType, filterOperation?: FilterOperation, filterValue?: number | string) {
    return Finder.fetchLites({
      queryName: UserEntity,
      filterOptions: filterOperation ? [
        { token: UserEntity.token(a => a.state), operation: 'DistinctTo', value: "Deactivated" },
        { token: UserEntity.token(a => a.entity).mixin(UserWorkLogMixin).append(a => a.contract?.entity?.averageWorkDay), operation: 'GreaterThan', value: 0 },
        { token: UserEntity.token(a => a.id), operation: filterOperation, value: filterValue }
      ] : [],
      orderOptions: [{ token: UserEntity.token(a => a.id), orderType }],
      count: 1
    }).then(list => list.singleOrNull());
  }

  var hasBillingAccess = BillingDocumentEntity.tryTypeInfo() != undefined;
  return (
    <div className="my-3 py-3 px-3 bg-body rounded shadow-sm">
      {hasRejectedWorkLogs && is(model.user, AppContext.currentUser) && <MessageModal
        style={'warning'}
        size='lg'
        title={WorkLogMessage.RejectedWorkLogs.niceToString()}
        message={
          <div>
            <h6 className='mt-5'>{WorkLogMessage.TheFollowingWorkLogsAreRejectedPleaseEditThemAccorgingToTheRejectCause.niceToString()}</h6>
            <fieldset className='my-3'>
              <legend>{WorkLogMessage.RejectedWorkLogs.niceToString()}</legend>
              <SearchControl                
                showHeader={false}
                showFooter={false}
                findOptions={{
                  queryName: WorkLogEntity,
                  filterOptions: [
                    { token: WorkLogEntity.token(wl => wl.user), value: model.user },
                    { token: WorkLogEntity.token(wl => wl.state), value: WorkLogState.value('Rejected') },
                    { token: WorkLogEntity.token(wl => wl.date), operation: 'GreaterThanOrEqual', value: DateTime.now().minus({ 'months': 3}) }
                  ]
                }}
              />
            </fieldset>
          </div>}
        buttons={'ok'}
        onExited={() => null}
      />}
      <div className="row">
        <div className="col-sm-3">
          <div style={{ display: "flex", marginBottom: "15px" }}>
            <LinkButton title={WorkLogMessage.Previous.niceToString()} onClick={e => { changeDate(model, DateTime.fromISO(model.currentMonth).minus({ month: 1 })) }} style={{ marginRight: "5px", color: "var(--bs-tertiary-color)" }}>
              <FontAwesomeIcon icon="circle-arrow-left" size="2x" />
            </LinkButton>
            <DateTimeLine ctx={ctx.subCtx(m => m.currentMonth)} onChange={e => changeDate(model, DateTime.fromISO(e.newValue).startOf('month'))} format="MMMM yyyy" formGroupStyle="SrOnly" showTimeBox={false} />
            <LinkButton title={WorkLogMessage.Next.niceToString()} onClick={e => { changeDate(model, DateTime.fromISO(model.currentMonth).plus({ month: 1 })) }} style={{ marginLeft: "5px", color: "var(--bs-tertiary-color)" }} >
              <FontAwesomeIcon icon="circle-arrow-right" size="2x" />
            </LinkButton>
          </div>
        </div>
        <div className="col-sm-3">
          <div style={{ display: "flex", marginBottom: "15px" }}>
            {hasBillingAccess && <LinkButton title={WorkLogMessage.Previous.niceToString()} onClick={e => {

              var user = ctx.value.user == null ? fetchUser("Descending") :
                fetchUser("Descending", "LessThan", ctx.value.user.id).then(val => val ?? fetchUser("Descending"));

              user.then(u => {
                ctx.value.user = u!;
                forceUpdate();
              });

            }} style={{ marginRight: "5px", color: "var(--bs-tertiary-color)" }}>
              <FontAwesomeIcon aria-hidden={true} icon="circle-arrow-left" size="2x" />
            </LinkButton>
            }
            <EntityLine ctx={ctx.subCtx(m => m.user)} formGroupStyle="SrOnly" placeholderLabels onChange={forceUpdate} />
            {hasBillingAccess && <LinkButton title={WorkLogMessage.Next.niceToString()} onClick={e => {

              var user = ctx.value.user == null ? fetchUser("Ascending") :
                fetchUser("Ascending", "GreaterThan", ctx.value.user.id).then(val => val ?? fetchUser("Ascending"));

              user.then(u => {
                ctx.value.user = u!;
                forceUpdate();
              });

            }} style={{ marginLeft: "5px", color: "var(--bs-tertiary-color)" }} >
              <FontAwesomeIcon aria-hidden={true} icon="circle-arrow-right" size="2x" />
            </LinkButton>
            }
          </div>

        </div>
        <div className="col-sm-6 text-end pt-4">
          <button type="button" className={classes("btn btn-xs btn-outline-primary mb-2 ms-auto", !progressbarMode && "active")} onClick={() => {
            window.localStorage.setItem("CP_Progressbar", "");
            setProgressbarMode(false);
          }
          }><FontAwesomeIcon aria-hidden={true} icon="stopwatch" /> {WorkLogMessage.Hours.niceToString()}</button>
          <button type="button" className={classes("btn btn-xs btn-outline-primary mb-2 ms-2", progressbarMode && "active")} onClick={() => {
            window.localStorage.setItem("CP_Progressbar", "true");
            setProgressbarMode(true);
          }
          }><FontAwesomeIcon aria-hidden={true} icon="bars-progress" /> {WorkLogMessage.ProgressBar.niceToString()}</button>
        </div>
      </div>
      {
        model && <CalendarTable calendarModel={model} workingLogs={workingLogs}
          workLocationLogs={workLocationLogs}
          typeHours={typeHours}
          dayStates={dayStates}
          showProgressbar={progressbarMode}
          reload={() => {
            reloadWL();
            reloadWLL();
            reloadTH();
            reloadDS();
          }} />
      }
    </div >
  );
}


function CalendarTable(p: {
  calendarModel: CalendarModelEntiy,
  workingLogs: { [date: string]: number } | undefined,
  workLocationLogs: { [date: string]: WorkLocationLogEntity } | undefined,
  typeHours: { [date: string]: { [type:string]: number } } | undefined | null,
  dayStates: { [date: string]: WorkLogsClient.DayState } | undefined | null,
  showProgressbar: boolean,
  reload: () => void
}) {

  var hasBilling = Navigator.isViewable(BillingDocumentEntity);
  const averageWorkDay = Finder.useInDB(p.calendarModel.user, UserEntity.token(u => u.entity).mixin(UserWorkLogMixin).append(u => u.contract?.entity?.averageWorkDay), [p.calendarModel.user]);

  React.useEffect(() => {
    setDaySelected(null);
  }, [p.calendarModel.currentMonth, p.calendarModel.user]);

  const [daySelected, setDaySelected] = React.useState<DateTime | null>(null);

  const searchControlRef = React.useRef<SearchControlHandler>(null);

  const tableRef = React.useRef<HTMLTableElement>(null);

  const month = DateTime.fromISO(p.calendarModel.currentMonth);
  const start = DateTime.fromISO(p.calendarModel.startDate);
  const end = DateTime.fromISO(p.calendarModel.endDate);
  const today = DateTime.local().startOf("day");

  console.log(averageWorkDay);
  function weekDays(monday: DateTime): string[] {
    const result: string[] = [];
    for (let wd = 1; wd <= 7; wd++) {
      const day = monday.set({ weekday: wd as WeekdayNumbers });
      result.push(day.toISODate()!)
    }

    return result;
  }

  function weekWorkingDays(monday: DateTime): string[] {
    const result: string[] = [];
    for (let wd = 1; wd <= 5; wd++) {
      const day = monday.set({ weekday: wd as WeekdayNumbers });
      result.push(day.toISODate()!)
    }

    return result;
  }
  function cellStyle(date: DateTime): string {
    return classes("calendar-table-cell",
      month.month != date.month && "gray",
      daySelected?.valueOf() == date.valueOf() && "selected",
      date.valueOf() == today.valueOf() && "current-day");
  }

  function handleDoubleClick(date: DateTime) {
    Finder.fetchLites({
      queryName: WorkLogEntity,
      filterOptions: [
        { token: WorkLogEntity.token(a => a.user), value: p.calendarModel.user },
        { token: WorkLogEntity.token(a => a.date), value: daySelected!.toISODate()! },
      ],
      orderOptions: [
        { token: WorkLogEntity.token(a => a.startTime), orderType: "Ascending" }
      ],
      count: 1
    })
      .then(lites => {
        if (lites.length == 0)
          createWorkLog(date);
        else
          Navigator.view(lites[0], { createNew: () => Constructor.constructPack(WorkLogEntity, { date: date.toISODate()!, user: p.calendarModel.user }) })
            .then(() => { p.reload(); searchControlRef.current?.doSearch({ dataChanged: true }); });

      });
  }

  function handleOnClick(e: React.MouseEvent<any>, date: DateTime) {
    e.preventDefault();

    setDaySelected(date);

    createWorkLog(date);
  }

  function handleWorkLocationClick(e: React.MouseEvent<any>, date: DateTime) {
    e.preventDefault();
    e.stopPropagation();

    //setDaySelected(date);

    if (p.workLocationLogs == null)
      return;

    const formattedDay = date.toISODate()!;
    const wl = p.workLocationLogs[formattedDay];

    if (!wl) {
      Constructor.construct(WorkLocationLogEntity, { date: date.toISODate()!, user: p.calendarModel.user, workLocation: "Home" })
        .then((wll) => wll && Operations.API.executeEntity(wll, WorkLocationLogOperation.Save))
        .then(() => p.reload());
    }
    else if (wl.workLocation == "Home") {
      wl.workLocation = "Office";
      wl.modified = true;
      Operations.API.executeEntity(wl, WorkLocationLogOperation.Save)
        .then(() => p.reload());
    } else if (wl.workLocation == "Office") {
      wl.workLocation = "Customer";
      wl.modified = true;
      Operations.API.executeEntity(wl, WorkLocationLogOperation.Save)
        .then(() => p.reload());
    } else {
      Operations.API.deleteLite(toLite(wl), WorkLocationLogOperation.Delete)
        .then(() => p.reload());
    }
  }

  function handleLockDayClick(e: React.MouseEvent<any>, date: DateTime) {
    e.preventDefault();
    e.stopPropagation();

    setDaySelected(date);

    if (p.dayStates == null)
      return;

    const formattedDay = date.toISODate()!;
    const ds = p.dayStates[formattedDay]?.userDayState;

    if (!ds) {
      Constructor.construct(UserDayStateEntity, { date: date.toISODate()!, user: p.calendarModel.user, locked: date.weekday < 6 })
        .then((uds) => uds && Operations.API.executeEntity(uds, UserDayStateOperation.Save))
        .then(() => {
          p.reload();
          searchControlRef.current?.doSearch({ dataChanged: true });
        });
    }
    else {
      ds.locked = !ds.locked;
      ds.modified = true;
      Operations.API.executeEntity(ds, UserDayStateOperation.Save)
        .then(() => {
          p.reload();
          searchControlRef.current?.doSearch({ dataChanged: true });
        });
    }
  }

  function createWorkLog(date: DateTime) {

    Constructor.constructPack(WorkLogEntity, { date: date.toISODate()!, user: p.calendarModel.user })
      .then((ep) => Navigator.view(ep!, { createNew: () => Constructor.constructPack(WorkLogEntity, { date: date.toISODate()!, user: p.calendarModel.user }) }))
      .then(() => { p.reload(); searchControlRef.current?.doSearch({ dataChanged: true }) });
  }

  const handleOnClickBillableHour = (e: React.MouseEvent<any>, day: DateTime) => {

    var url = AppContext.toAbsoluteUrl(`/billableDay/${p.calendarModel.user.id}/${day.toISODate()!}`);

    window.open(url);
  }

  var formatter = toNumberFormat("0.##");
  var ti = getTypeInfo(WorkLogEntity);
  function formatNumber(num: number | undefined | null) {
    if (num == null)
      return null;

    return formatter.format(num);
  }

  return (
    <div>
      <table className="calendar-table" ref={tableRef}>
        <thead>
          <tr>
            <th className="calendar-table-cell-small">KW</th>
            {Array.range(1, 8).map(wd =>
              <th key={wd} className={wd < 6 ? classes("calendar-table-cell-header") : classes("calendar-table-cell-header weekend")} style={{ width: '13%' } }>
                {start.set({ weekday: wd as WeekdayNumbers }).toFormat("ccc")}
              </th>)}
            <th className="calendar-table-cell-small">Total</th>
          </tr>
        </thead>
        <tbody>
          {weekStarts(start, end).map(monday =>
            <React.Fragment key={monday.toISO()!}>
              <tr style={{ height: 120}}>
                <td className="calendar-table-cell-small">{monday.weekNumber}</td>
                {Array.range(1, 8).map(wd => {

                  var day = monday.set({ weekday: wd as WeekdayNumbers });
                  var dayFormatted = day.toISODate()!;
                  var workLocation = p.workLocationLogs?.[dayFormatted]?.workLocation;
                  var canNotSetOlderThanTwoWeek = WorkLocationLogEntity.typeInfo().minTypeAllowed == "None" && day < DateTime.now().startOf('day').plus({ day: -13 });
                  var dayState = p.dayStates?.[dayFormatted];

                  var canNotLock = dayState?.exceedsConsecutiveTime && dayState.userDayState?.locked != true;

                  return (
                    <td className={cellStyle(day)} data-day={dayFormatted}
                      onClick={() => setDaySelected(day)} onDoubleClick={() => handleDoubleClick(day)} key={monday.weekNumber.toString() + "_" + wd.toString()} >
                      <div style={{ display: "flex", justifyContent: "space-between", marginLeft: "5px", flexWrap: "wrap" }}>
                        <div>
                          {day.toFormat("d")} &nbsp;
                          {(workLocation != null || !canNotSetOlderThanTwoWeek) && <LinkButton
                            title={workLocation == null ? undefined : WorkLocation.niceToString(workLocation)}
                            onClick={e => handleWorkLocationClick(e, day)}
                            tabIndex={0}
                            onDoubleClick={e => { e.stopPropagation() }}
                            style={{ width: "20px", display: "inline-block", textAlign: "center" }}
                            className={workLocation != null ? "" : "calendar-create-hour"}>
                            {renderWorkLocationIcon(workLocation)}
                          </LinkButton>}
                        </div>
                        <div style={{ minWidth: 60 }}>
                          {<span className="me-2">{dayState?.userDayState?.locked && dayState?.state == 'Approved' && !isPermissionAuthorized(WorklogPermission.UnlockApprovedDay) ? <FontAwesomeIcon icon="lock" color="var(--bs-body-color)" title={WorkLogMessage.DayIsLockedAndApproved.niceToString()} /> :
                            <LinkButton
                              tabIndex={0}
                              title={dayState?.exceedsConsecutiveTime ? DayLogWarning.niceToString('ExceedsConsecutiveTimeLimit') :
                                dayState?.userDayState == null && day.weekday >= 6 && p.workingLogs?.[dayFormatted] == null ? WorkLogMessage.UnlockTheDay.niceToString() :
                                  dayState?.userDayState?.locked ? WorkLogMessage.UnlockTheDay.niceToString() : WorkLogMessage.LockTheDay.niceToString()}

                              onClick={canNotLock ? undefined : e => handleLockDayClick(e, day)}
                              onDoubleClick={e => { e.stopPropagation() }}
                              style={{ width: "20px", display: "inline-block", textAlign: "center", cursor: canNotLock ? 'not-allowed' : undefined }}
                            >
                              <FontAwesomeIcon aria-hidden={true} icon={(dayState?.userDayState == null && day.weekday >= 6 && p.workingLogs?.[dayFormatted] == null) || dayState?.userDayState?.locked ? "lock" : "lock-open"}
                                color={(dayState?.userDayState == null && day.weekday >= 6 && p.workingLogs?.[dayFormatted] == null) || dayState?.userDayState?.locked ? "var(--bs-body-color)" : "var(--bs-warning)"} />
                            </LinkButton>}</span>}
                          <RenderWorkLogState state={p.dayStates?.[dayFormatted]?.state} />
                        </div>
                        <div>
                          <div style={{ minWidth: 26 }}>
                            {!dayState?.userDayState?.locked && <LinkButton title={SearchMessage.CreateNew0_G.niceToString().forGenderAndNumber(ti.gender).formatWith(ti.niceName)} onClick={e => handleOnClick(e, day)} className={"btn btn-xs btn-primary calendar-create-hour"} >
                              <FontAwesomeIcon icon="plus" />
                            </LinkButton>}
                          </div>
                        </div>
                      </div>
                      <div className="d-flex flex-column">
                        <div className="working-hour-day">
                          {p.workingLogs && hoursToDuration(p.workingLogs![dayFormatted])}
                        </div>
                        {
                          !p.showProgressbar && (
                            <div className="d-flex justify-content-between">
                              <button
                                type="button"
                                className="billing-hour-day ms-1"
                                style={{
                                  background: "inherit",
                                  border: "inherit"
                                }}
                                onClick={hasBilling ? (e => handleOnClickBillableHour(e, day)) : undefined}
                                title={WorkLogMessage.Billable.niceToString()}>
                                {p.typeHours && hoursToDuration(p.typeHours![dayFormatted]?.['Billable'])}
                              </button>

                              <button
                                type="button"
                                className="ibof-hour-day"
                                style={{
                                  background: "inherit",
                                  border: "inherit"
                                }}
                                onClick={hasBilling ? (e => handleOnClickBillableHour(e, day)) : undefined}
                                title={WorkLogMessage.IBOF.niceToString()}>
                                {p.typeHours && hoursToDuration(p.typeHours![dayFormatted]?.['IBOF'])}
                              </button>

                              <button
                                type="button"
                                className="micromacro-hour-day me-1"
                                style={{
                                  background: "inherit",
                                  border: "inherit"
                                }}
                                onClick={hasBilling ? (e => handleOnClickBillableHour(e, day)) : undefined}
                                title={WorkLogMessage.MicroMacro.niceToString()}>
                                {p.typeHours && hoursToDuration(p.typeHours![dayFormatted]?.['MicroMacro'])}
                              </button>
                            </div>
                          )
                        }

                        {
                          p.showProgressbar && p.workingLogs && p.typeHours && p.workingLogs![dayFormatted] > 0 &&
                          <MultiColorProgress
                            onClick={hasBilling ? (e => handleOnClickBillableHour(e, day)) : undefined}
                            billable={p.typeHours![dayFormatted]?.['Billable'] ?? 0}
                            IBOF={p.typeHours![dayFormatted]?.['IBOF'] ?? 0}
                            microMacro={p.typeHours![dayFormatted]?.['MicroMacro'] ?? 0}
                            total={p.workingLogs![dayFormatted] ?? 0}
                            max={averageWorkDay ?? 8}
                          />
                        }
                      </div>
                    </td>
                  );
                })}
                <td className="calendar-table-cell-sum-week">
                  {weekWorkingDays(monday).every(d => p.dayStates?.[d]?.state == 'Approved') && <RenderWorkLogState state={'Approved'} />}
                  <div className="d-flex flex-column">
                  <div className="working-hour-week">
                    {p.workingLogs && formatNumber(weekDays(monday).sum(d => p.workingLogs![d] ?? 0))}
                  </div>
                  {
                    !p.showProgressbar && <div className="d-flex" style={{ justifyContent: 'space-between' }}>
                      <div className="billing-hour-week ps-2" title={WorkLogMessage.Billable.niceToString()} >
                        {p.typeHours && formatNumber(weekDays(monday).sum(d => p.typeHours![d]?.['Billable'] ?? 0))}
                      </div>
                      <div className="ibof-hour-week" title={WorkLogMessage.IBOF.niceToString()} >
                        {p.typeHours && formatNumber(weekDays(monday).sum(d => p.typeHours![d]?.['IBOF'] ?? 0))}
                      </div>
                      <div className="micromacro-hour-week pe-2" title={WorkLogMessage.MicroMacro.niceToString()} >
                        {p.typeHours && formatNumber(weekDays(monday).sum(d => p.typeHours![d]?.['MicroMacro'] ?? 0))}
                      </div>
                    </div>
                  }
                  {
                    p.showProgressbar && p.workingLogs && p.typeHours && weekDays(monday).sum(d => p.workingLogs![d] ?? 0) > 0 &&
                    <MultiColorProgress
                      billable={weekDays(monday).sum(d => p.typeHours![d]?.['Billable'] ?? 0)}
                      IBOF={weekDays(monday).sum(d => p.typeHours![d]?.['IBOF'] ?? 0)}
                      microMacro={weekDays(monday).sum(d => p.typeHours![d]?.['MicroMacro'] ?? 0)}
                      total={weekDays(monday).sum(d => p.workingLogs![d] ?? 0)}
                      max={(averageWorkDay ?? 8 ) * 5}
                    />
                  }
                  </div>
                </td>
              </tr>
              {daySelected?.weekNumber == monday.weekNumber &&
                <tr className="calendar-table-space">
                  <td colSpan={9}>
                    <div style={{ maxWidth: tableRef.current ? (tableRef.current.clientWidth - 10) : undefined }}>
                      <SearchControl showHeader={false} showFooter={false} ref={searchControlRef}
                        defaultRefreshMode="Auto"
                        onSearch={(fop, dataChange) => dataChange && p.reload()}
                        findOptions={{
                          queryName: WorkLogEntity,
                          includeDefaultFilters: false,
                          filterOptions: [
                            { token: WorkLogEntity.token(a => a.user), value: p.calendarModel.user },
                            { token: WorkLogEntity.token(a => a.date), value: daySelected!.toISODate()! },
                          ],
                          orderOptions: [
                            { token: WorkLogEntity.token(a => a.startTime), orderType: "Ascending" }
                          ],
                          columnOptionsMode: hasBilling ? "ReplaceAll" : "Add",
                          columnOptions: hasBilling ? [
                            { token: WorkLogEntity.token(a => a.id) },
                            { token: "Locked" },
                            { token: WorkLogEntity.token(a => a.state) },
                            { token: WorkLogEntity.token(a => a.date) },
                            { token: WorkLogEntity.token(a => a.startTime) },
                            { token: WorkLogEntity.token(a => a.endTime) },
                            { token: WorkLogEntity.token(a => a.duration) },
                            { token: WorkLogEntity.token(a => a.entity).expression<number>("BillableTime") },
                            { token: WorkLogEntity.token(a => a.entity).expression<number>("IBOFTime") },
                            { token: WorkLogEntity.token(a => a.entity).expression<number>("MicroMacroTime") },
                            { token: WorkLogEntity.token(a => a.entity.billable!.order.entity?.navisionOrderNumber), displayName: OrderProjectEntity.niceName() },
                            { token: WorkLogEntity.token(a => a.task) },
                            { token: WorkLogEntity.token(a => a.task.entity!.domain) },
                            { token: WorkLogEntity.token(a => a.comment) },
                          ] : [],
                          pagination: { mode: "All" },
                        }} />
                    </div>
                  </td>
                </tr>
              }
            </React.Fragment>
          )}
        </tbody>
      </table>
    </div>
  );
}

function MultiColorProgress(p: { billable: number, IBOF: number, microMacro: number, total: number, max: number, onClick?: (e: React.MouseEvent) => void }) {

  var nonBillable = p.total - p.billable - p.IBOF - p.microMacro;

  var total = Math.max(p.total, p.max);

  function percent(val: number) {
    return ((val / total) * 100);
  }

  return (
      <button
        type="button"
        className={classes("progress mt-3 mx-2 worklog-progress", p.onClick && "sf-pointer")}
        onClick={p.onClick}
        style={{ padding: 0, border: "none", background: "none" }}
      >
      <div className="progress-bar" role="progressbar" style={{ width: percent(p.billable) + "%", backgroundColor: getOrderPositionTypeToColor("Billable") }} aria-valuenow={percent(p.billable)} aria-valuemin={0} aria-valuemax={100} title={WorkLogMessage.Billable.niceToString() + ": " + hoursToDuration(p.billable)}  ></div>
      <div className="progress-bar" role="progressbar" style={{ width: percent(p.IBOF) + "%", backgroundColor: getOrderPositionTypeToColor("IBOF") }} aria-valuenow={percent(p.IBOF)} aria-valuemin={0} aria-valuemax={100} title={WorkLogMessage.IBOF.niceToString() + ": " + hoursToDuration(p.IBOF)}  ></div>
      <div className="progress-bar" role="progressbar" style={{ width: percent(p.microMacro) + "%", backgroundColor: getOrderPositionTypeToColor("MicroMacro") }} aria-valuenow={percent(p.microMacro)} aria-valuemin={0} aria-valuemax={100} title={WorkLogMessage.MicroMacro.niceToString() + ": " + hoursToDuration(p.microMacro)}></div>
      <div className="progress-bar" role="progressbar" style={{ width: percent(nonBillable) + "%", backgroundColor: getOrderPositionTypeToColor("NotBillable") }} aria-valuenow={percent(nonBillable)} aria-valuemin={0} aria-valuemax={100} title={WorkLogMessage.NotBillable.niceToString() + ": " + hoursToDuration(nonBillable)}></div>
    </button>
  );
}


function weekStarts(from: DateTime, to: DateTime): DateTime[] {
  var result = [];
  for (let current = from.set({ weekday: 1 }); current < to; current = current.plus({ day: 7 })) {
    result.push(current);
  }
  return result;
}
