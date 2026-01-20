import { DateTime } from 'luxon'
import * as React from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { TypeContext, EntityLine, DateTimeLine } from '@framework/Lines'
import { useAPIWithReload, useForceUpdate } from '@framework/Hooks'
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization'
import { newLite } from '@framework/Reflection'
import { Navigator } from '@framework/Navigator'
import { classes } from '@framework/Globals'
import * as AppContext from '@framework/AppContext'
import { LinkButton } from '@framework/Basics/LinkButton'
import { UserPlanningModel, ResourcePlanRequest, ResourcePlanValueType } from './Meros.PlanningWork.DayPlan'
import { DayPlanClient } from './DayPlanClient'
import "./DayPlan.css"
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient';
import { toLite } from '@framework/Signum.Entities';

export default function UserPlanningPage(): React.JSX.Element {
  const params = useParams() as { userId?: string };
  const [searchParams] = useSearchParams();
  const forceUpdate = useForceUpdate();

  const model = React.useMemo(() => {
    
    const startDate = searchParams.get('startDate') ?? DateTime.now().startOf("month").toISODate()!;
    const endDate = searchParams.get('endDate') ?? DateTime.fromISO(startDate).plus({ "month": 1 }).endOf("month").toISODate()!;
    const userLite = params.userId ? newLite(UserEntity, params.userId): toLite(AuthClient.currentUser())

    return UserPlanningModel.New({
      user: userLite,
      startDate: startDate,
      endDate: endDate,
    });
  }, [params.userId, searchParams]);

  Navigator.useFillToString(model.user);


  const ctx = TypeContext.root(model, { formGroupStyle: 'Basic' });

  React.useEffect(() => {
    if (model.user && model.user.id != params.userId 
      && model.startDate && model.startDate != searchParams.get('startDate') 
      && model.endDate && model.endDate != searchParams.get('endDate')) {
      AppContext.navigate(DayPlanClient.userQueryUrl(model.user, model.startDate, model.endDate), { replace: true });
    }
  }, [model.user, model.startDate, model.endDate]);

  const [dayPlans, reloadDayPlans] = useAPIWithReload(
    () => model.user && model.startDate && model.endDate ? DayPlanClient.API.usersPlans(
      ResourcePlanRequest.New({
        userOrGroup: model.user,
        startDate: model.startDate,
        endDate: model.endDate,
        valueType: 'TotalHours' as ResourcePlanValueType
      })
    ) : Promise.resolve([]),
    [model.user, model.startDate, model.endDate],
    { avoidReset: true }
  );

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
    if (!dayPlans) return {};
    return dayPlans.groupBy(dp => dp.date).toObject(gr => gr.key, gr => gr.elements.first());
  }, [dayPlans]);

  function handlePreviousMonth() {
    const newStart = DateTime.fromISO(model.startDate).minus({ month: 1 });
    model.startDate = newStart.startOf('month').toISODate()!;
    model.endDate = newStart.endOf('month').toISODate()!;
    forceUpdate();
  }

  function handleNextMonth() {
    const newStart = DateTime.fromISO(model.startDate).plus({ month: 1 });
    model.startDate = newStart.startOf('month').toISODate()!;
    model.endDate = newStart.endOf('month').toISODate()!;
    forceUpdate();
  }

  return (
    <div className="container-fluid">
      <div className="row">
        <div className="col-sm-4 bg-light p-3" style={{ minHeight: '100vh' }}>
          <div className="d-flex justify-content-between align-items-center mb-3">
            <LinkButton onClick={handlePreviousMonth} title="Previous Month">
              <FontAwesomeIcon icon="circle-arrow-left" size="2x" />
            </LinkButton>
            <h4>{DateTime.fromISO(model.startDate).toFormat('MMMM yyyy')}</h4>
            <LinkButton onClick={handleNextMonth} title="Next Month">
              <FontAwesomeIcon icon="circle-arrow-right" size="2x" />
            </LinkButton>
          </div>
          
          <div className="mb-3">
            <EntityLine ctx={ctx.subCtx(m => m.user)} onChange={forceUpdate} />
          </div>

          <div className="row mb-3">
            <div className="col-sm-6">
              <DateTimeLine ctx={ctx.subCtx(m => m.startDate)} onChange={forceUpdate} />
            </div>
            <div className="col-sm-6">
              <DateTimeLine ctx={ctx.subCtx(m => m.endDate)} onChange={forceUpdate} />
            </div>
          </div>

          <div className="mb-3">
            <h6>Summary</h6>
            {dayPlans && (
              <div>
                <div>Total Days: {days.length}</div>
                <div>Working Days: {days.filter(d => DateTime.fromISO(d).weekday <= 5).length}</div>
                <div>Total Hours: {dayPlans.sum(dp => dp.availableTime).toFixed(2)}</div>
              </div>
            )}
          </div>
        </div>

        <div className="col-sm-8 p-3">
          <h3 className="mb-3">Day Plans Calendar</h3>
          {model.user && renderCalendar()}
        </div>
      </div>
    </div>
  );

  function renderCalendar() {
    const start = DateTime.fromISO(model.startDate);
    const weeks = getWeeks(start, DateTime.fromISO(model.endDate));

    return (
      <div className="calendar-container">
        <table className="table table-bordered">
          <thead>
            <tr>
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => (
                <th key={day} className="text-center">{day}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weeks.map((week, weekIdx) => (
              <tr key={weekIdx}>
                {week.map((date, dayIdx) => {
                  const dayPlan = date ? dayPlansByDate[date] : null;
                  const isWeekend = date ? DateTime.fromISO(date).weekday >= 6 : false;
                  const isToday = date === DateTime.now().toISODate();
                  const isCurrentMonth = date ? DateTime.fromISO(date).month === start.month : false;

                  return (
                    <td 
                      key={dayIdx}
                      className={classes(
                        "p-2",
                        isWeekend && "bg-light",
                        isToday && "border-primary border-2",
                        !isCurrentMonth && "text-muted"
                      )}
                      style={{ minHeight: '100px', verticalAlign: 'top' }}
                    >
                      {date && (
                        <>
                          <div className="fw-bold">{DateTime.fromISO(date).day}</div>
                          {dayPlan && (
                            <div className="small mt-2">
                              <div>Available: {dayPlan.availableTime.toFixed(1)}h</div>
                              {dayPlan.domainPlans.length > 0 && (
                                <div className="text-primary">
                                  Projects: {dayPlan.domainPlans.length}
                                </div>
                              )}
                              {dayPlan.isHolidayFromCalendar && (
                                <div className="text-danger">
                                  <FontAwesomeIcon icon="umbrella-beach" /> Holiday
                                </div>
                              )}
                            </div>
                          )}
                        </>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  function getWeeks(start: DateTime, end: DateTime): (string | null)[][] {
    const weeks: (string | null)[][] = [];
    let currentWeek: (string | null)[] = [];
    
    // Start from the first day of the week containing start date
    const firstDayOfWeek = start.startOf('week');
    let current = firstDayOfWeek;
    
    // Fill initial days before start date
    while (current < start) {
      currentWeek.push(null);
      current = current.plus({ day: 1 });
    }
    
    // Fill all days from start to end
    current = start;
    while (current <= end) {
      if (currentWeek.length === 7) {
        weeks.push(currentWeek);
        currentWeek = [];
      }
      currentWeek.push(current.toISODate()!);
      current = current.plus({ day: 1 });
    }
    
    // Fill remaining days of the last week
    while (currentWeek.length < 7) {
      currentWeek.push(null);
    }
    
    if (currentWeek.length > 0) {
      weeks.push(currentWeek);
    }
    
    return weeks;
  }
}
