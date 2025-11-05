import { DateTime, Duration } from 'luxon'
import * as React from 'react'
import { useParams } from 'react-router-dom'
import { TypeContext, AutoLine, EntityLine } from '@framework/Lines'
import { useAPI, useForceUpdate, useAPIWithReload, Size, useSize } from '@framework/Hooks'
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient'
import { toLite, Lite, is, getMixin, liteKey, getToString } from '@framework/Signum.Entities'
import { newLite } from '@framework/Reflection'
import * as AppContext from '@framework/AppContext'
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization'
import '../Templates/WorkLog.css'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { Navigator } from '@framework/Navigator'
import * as d3 from 'd3'
import { Rule } from '@extensions/Signum.Chart/D3Scripts/Components/Rule'
import { translate } from '@extensions/Signum.Chart/D3Scripts/Components/ChartUtils'
import TextEllipsis from '@extensions/Signum.Chart/D3Scripts/Components/TextEllipsis'
import { BillableDayModel, BillableDayRequestModel, WorkDayRequestModel, WorkLogEntity, WorkLogMessage } from '../Meros.WorkLogs'
import { getOrderPositionTypeToColor, WorkLogsClient } from '../WorkLogsClient'
import { UserWorkLogMixin } from '../Meros.WorkLogs'
import { HourBlock, minMaxHours } from '../Templates/WorkLog'
import { LinkButton } from '../../../Framework/Signum/React/Basics/LinkButton'

function getUser(userId: string, onLoaded: () => void): Lite<UserEntity> {
  var lite = newLite(UserEntity, userId);
  Navigator.API.fillLiteModels(lite).then(onLoaded);
  return lite;
}



export default function BillableDayPage(): React.JSX.Element {
  const params = useParams() as { userId: string | undefined, date: string | undefined };

  function handleDayClick(e: React.MouseEvent<HTMLAnchorElement>, dayDelta: number) {
    e.preventDefault();
    model.date = DateTime.fromISO(model.date).plus({ days: dayDelta }).toISODate()!;
    forceUpdate();
  }

  var url = params;
  const forceUpdate = useForceUpdate();

  var model = React.useMemo(() => {
    return BillableDayModel.New({
      date: url.date ? DateTime.fromISO(url.date).toISODate()! : DateTime.local().startOf("day").toISODate()!,
      user: url.userId ? getUser(url.userId, forceUpdate) : toLite(AuthClient.currentUser()),
    });
  }, [url.userId, url.date]);

  var ctx = TypeContext.root(model);

  const { size, setContainer } = useSize({initialTimeout: 100, resizeTimeout: 100});

  React.useEffect(() => {
    
    if (model.date != null && model.user != null) {
      var date = model.date;
      if (date != url.date || model.user.id != url.userId)
        AppContext.navigate(`/billableDay/${model.user.id}/${date}`, { replace : true });
    }
  }, [model.date, model.user]);

  return(
    <div>
      
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <div style={{ display: "flex" }}>
          <LinkButton title={WorkLogMessage.Previous.niceToString()} onClick={e => handleDayClick(e, -1)} style={{ marginRight: "5px", color: WorkLogsClient.defaultGray, cursor: "pointer", justifyContent: "flex-start" }} >
            <FontAwesomeIcon icon="circle-arrow-left" size="2x" />
          </LinkButton>
          <AutoLine ctx={ctx.subCtx(m => m.date)} onChange={forceUpdate} formGroupStyle="SrOnly" />
          <LinkButton title={WorkLogMessage.Next.niceToString()} onClick={e => handleDayClick(e, +1)} style={{ marginLeft: "5px", color: WorkLogsClient.defaultGray, cursor: "pointer", justifyContent: "flex-start"}} >
            <FontAwesomeIcon icon="circle-arrow-right" size="2x" />
          </LinkButton>
   
          <EntityLine ctx={ctx.subCtx(m => m.user)} onChange={forceUpdate} formGroupHtmlAttributes={{className: "ms-4"}}/>
        </div>

      </div>

      <div ref={setContainer} style={{ minHeight: 12 * hourHeight }}>
        {size && model.date && model.user && <BillableDay model={model} size={size} user={model.user} />}
      </div>
    </div>
  );
}

function hourMinutes(d: Duration) {
  return d.toFormat("hh:mm");
}


function useRetrieveUser(user: Lite<UserEntity> | undefined): UserEntity | undefined | null {

  return useAPI(() =>
    (user == null) ? Promise.resolve(null) :
      is(user, AuthClient.currentUser()) ? Promise.resolve(AuthClient.currentUser()) : Navigator.API.fetch(user), [user]);
}


const hourHeight = 30;

function BillableDay(p: { model: BillableDayModel, size: Size, user: Lite<UserEntity> }) {

  function handleWorkClick(event: React.MouseEvent | React.KeyboardEvent, wh: WorkLogEntity) {
    Navigator.view(toLite(wh))
      .then(() => reload());
  }

  function handleBillableClick(event: React.MouseEvent | React.KeyboardEvent, bh: WorkLogEntity) {
    Navigator.view(toLite(bh))
      .then(() => reload());
  }

  const marginHours = 2;

  var taskMargin =  10;
  var textXMargin = 30;
  var textYMargin = 22;
  var iconMargin = 40;

  var model = p.model;

  var [workingHours, reloadWH] = useAPIWithReload(signal =>
    model.date == null || model.user == null ? Promise.resolve(null) :
      WorkLogsClient.API.workDay(WorkDayRequestModel.New({ date: model.date, user: model.user })), [model.date, model.user]);

  var [billedHours, reloadBH] = useAPIWithReload(signal =>
    model.date == null || model.user == null ? Promise.resolve(null) :
      WorkLogsClient.API.billableDay(BillableDayRequestModel.New({ date: model.date, user: model.user }))
    , [model.date, model.user]);

  var billableLogsGroups = billedHours && billedHours.groupBy(bh => liteKey(bh.order));

  function reload() {
    reloadBH();
    reloadWH();
  }

  var user = useRetrieveUser(p.user);

  if (user == null || workingHours == null)
    return null;

  const typicalDay = getMixin(user, UserWorkLogMixin).typicalDay;

  var { maxHour, minHour } = minMaxHours(marginHours, [
    typicalDay && { startTime: typicalDay.startWorkTime, endTime: typicalDay.endWorkTime },
    ...workingHours?.map(wp => wp.workLog) || [],
    ...billedHours?.map(dto => dto.workLog) || [],
  ]);

  var height = (maxHour - minHour) * hourHeight;

  var xRule = Rule.create({
    margin: 40,
    workLogs: '*',
    billingHours: billableLogsGroups == null ? 0 : (billableLogsGroups.length.toString() + '*') ,
  }, p.size.width - 20);

  var yRule = Rule.create({
    header: 50,
    hours: height,
  });


  var y = d3.scaleLinear()
    .domain([minHour, maxHour])
    .range([0, height]);

  var yInverse = d3.scaleLinear()
    .domain([0, height])
    .range([minHour, maxHour]);

  function yTime(timeSpan: string) {
    return y(Duration.fromISOTime(timeSpan).as("hours"))
  }


  function overlapsWH(workLog: WorkLogEntity): boolean {
  
    return workLog.startTime != null && workLog.endTime != null &&
      workingHours != null && workingHours.some(wp => is(wp.workLog, workLog) == false &&
        !(Duration.fromISOTime(wp.workLog.endTime).as("hours") <= Duration.fromISOTime(workLog.startTime).as("hours") ||
        Duration.fromISOTime(workLog.endTime).as("hours") <= Duration.fromISOTime(wp.workLog.startTime).as("hours")));
  }

  function overlapsBH(billableLogDTO: WorkLogsClient.BillableWorkLogDTO): boolean {
    const billableLog = billableLogDTO.workLog;

    return billableLog.startTime != null && billableLog.endTime != null &&
      billedHours != null && billedHours.some(dto => is(dto.workLog, billableLog) == false &&
        dto.customer.groups.some(gr1 => billableLogDTO.customer.groups.some(gr2 => is(gr1.element, gr2.element))) &&
        !(Duration.fromISOTime(dto.workLog.endTime).as("hours") <= Duration.fromISOTime(billableLog.startTime).as("hours")||
        Duration.fromISOTime(billableLog.endTime).as("hours") <= Duration.fromISOTime(dto.workLog.startTime).as("hours")));
  }

  var orderWidth = billableLogsGroups ? xRule.size('billingHours') / billableLogsGroups.length : 0;
  return (
    <div>
      <svg width={xRule.totalSize} height={yRule.totalSize} role="img">
        <rect
          x={xRule.start('workLogs')} width={xRule.size('workLogs') + xRule.size("billingHours")}
          y={yRule.start('hours')} height={yTime(typicalDay.startWorkTime)}
          style={{ fill: "var(--bs-secondary-bg)" }} />
        <rect
          x={xRule.start('workLogs')} width={xRule.size('workLogs') + xRule.size("billingHours")}
          y={yRule.start('hours') + yTime(typicalDay.startLunchTime)} height={yTime(typicalDay.endLunchTime) - yTime(typicalDay.startLunchTime)}
          style={{ fill: "var(--bs-secondary-bg)" }} />
        <rect
          x={xRule.start('workLogs')} width={xRule.size('workLogs') + xRule.size("billingHours")}
          y={yRule.start('hours') + yTime(typicalDay.endWorkTime)} height={y(maxHour) - yTime(typicalDay.endWorkTime)}
          style={{ fill: "var(--bs-secondary-bg)" }} />

        <TextEllipsis textAnchor="middle" x={xRule.middle("workLogs")} y={35} maxWidth={xRule.size("workLogs")}>{WorkLogEntity.nicePluralName()}</TextEllipsis>

        {Array.range(minHour, maxHour).map(h =>
          <g key={h} className="y-hour-group" transform={translate(0, yRule.start('hours'))}>
            <line className="y-hour-line" y1={y(h)!} y2={y(h)!} x1={xRule.start('workLogs')} x2={xRule.end('billingHours')} stroke="LightGray" />
            <line className="y-half-hour-line" y1={y(h + 0.5)} y2={y(h + 0.5)} x1={xRule.start('workLogs')} x2={xRule.end('billingHours')} stroke="#e5e5e5" />
            <text transform={translate(0, y(h)!)} y="5" >{hourMinutes(Duration.fromObject({ hour: h }))}</text>
          </g>)}

        <rect
          x={xRule.end('workLogs') - 9} width="17"
          y={yRule.start('hours') - 1} height={y(maxHour) + 1}
          style={{ fill: "rgb(255, 255, 255)" }} />

        <line x1={xRule.end('workLogs') - 1} x2={xRule.end('workLogs') - 1} width="1"
          y1={yRule.start('hours') - 35} y2={yRule.start('hours') + y(maxHour)}
          stroke={WorkLogsClient.defaultGray} />
       
        {
          workingHours && workingHours.map(wp =>
            <HourBlock key={wp.workLog.id} title={getToString(wp.workLog.task) || "-"} comment={wp.workLog.comment || undefined} className="other-work-hour" project={wp.project}
              x={xRule.start('workLogs') + taskMargin}
              width={xRule.size('workLogs') - taskMargin * 2}
              y={yRule.start('hours') + yTime(wp.workLog.startTime)}
              height={yTime(wp.workLog.endTime) - yTime(wp.workLog.startTime)}
              overlaps={overlapsWH(wp.workLog)}
              onClick={(e) => handleWorkClick(e, wp.workLog)}
              leftColor={getOrderPositionTypeToColor(wp.orderPositionType)}
              isExtension={WorkLogsClient.isExtension(wp.workLog)}
            />)
        }

        {
          billableLogsGroups && billableLogsGroups.map((gr, i) => <a href={Navigator.navigateRoute(gr.elements[0].order)} onClick={e => { e.preventDefault(); Navigator.view(gr.elements[0].order).then(() => reload()) }} >
            <TextEllipsis textAnchor="middle" x={xRule.start('billingHours') + orderWidth * (i + .5)} y={35} maxWidth={orderWidth}>{getToString(gr.elements[0].customer)} {getToString(gr.elements[0].order)}</TextEllipsis></a>)
        }

        {
          billableLogsGroups && billableLogsGroups.map((bgr, i) => bgr.elements.map(dto =>
            <HourBlock key={dto.workLog.id} title={getToString(dto.task) || "-"} className="billable-work-hour"
              x={xRule.start('billingHours') + orderWidth * i  + taskMargin}
              width={orderWidth - taskMargin * 2}
              y={yRule.start('hours') + yTime(dto.workLog.startTime)}
              height={yTime(dto.workLog.endTime) - yTime(dto.workLog.startTime)}
              onClick={(e) => handleBillableClick(e, dto.workLog)}
              overlaps={overlapsBH(dto)}
              comment={dto.workLog.comment}
              leftColor={getOrderPositionTypeToColor(dto.orderPositionType)}
              isExtension={WorkLogsClient.isExtension(dto.workLog)}
            />))
        }
      </svg>
    </div>
  );
}
