import React, { Fragment, useState, useMemo } from 'react'
import { Calendar, luxonLocalizer, Views, Event, View } from 'react-big-calendar'
import { DateTime, Settings } from 'luxon'
import "react-big-calendar/lib/css/react-big-calendar.css"
import { useAPI } from '@framework/Hooks'
import { IModalProps, openModal } from '@framework/Modals'
import { Modal } from 'react-bootstrap'
import { BsSize } from '@framework/Components'
import { EntityControlMessage, JavascriptMessage } from '@framework/Signum.Entities'
import { ProjectClient } from '../../Meros.Project/ProjectClient'
import { ProtocolClient } from '../ProtocolClient'
import { OutlookEventSelectorMessage } from '../../Meros.Project/Meros.Project'
import { AzureADClient } from '../../../Framework/Extensions/Signum.Authorization.AzureAD/AzureADClient'
import { AzureADAuthenticator } from '../../../Framework/Extensions/Signum.Authorization.AzureAD/AzureADAuthenticator'

interface OutlookEventSelectorModalProps extends IModalProps<any> {
  title: React.ReactNode;
  message: React.ReactNode;
  size?: BsSize;
  dialogClassName?: string;
  date: DateTime;
}

function OutlookEventSelectorModal(p: OutlookEventSelectorModalProps): React.JSX.Element {
  const [show, setShow] = React.useState(true);
  const [selected, setSelected] = React.useState<ProjectClient.OutlookEvent | undefined>(undefined);

  function handleOkClicked() {
    setShow(false);
  }

  function handleCancelClicked() {
    setShow(false);
  }

  function handleOnExited() {
    p.onExited!(selected);
  }

  function handleOnEventSelect(event: Event) {
    setSelected(event.resource);
  }

  function handleOnDoubleClickEvent(event: Event) {
    setSelected(event.resource);
    setShow(false);
  }

  return (
    <Modal size={p.size || "xl" as any} show={show} onExited={handleOnExited}
      className="sf-selector-modal" dialogClassName={p.dialogClassName} onHide={handleCancelClicked}>
      <div className="modal-header">
        {p.title &&
          <h4 className="modal-title">
            {p.title}
          </h4>
        }
        <button type="button" className="btn-close" data-dismiss="modal" aria-label={EntityControlMessage.Close.niceToString()} onClick={handleCancelClicked} />
      </div>

      <div className="modal-body">
        <div>
          {p.message && (typeof p.message == "string" ? <p>{p.message}</p> : p.message)}
          <OutlookEventSelector date={p.date} onEventSelect={handleOnEventSelect} onDoubleClickEvent={handleOnDoubleClickEvent} />
        </div>
      </div>
      <div className="modal-footer">
          {selected && <h6 className="text-primary">{selected.subject} </h6>}
        <button type="button" onClick={() => handleOkClicked()}
          className="btn btn-primary mt-2 sf-ok-button" disabled={selected == undefined} >
          {JavascriptMessage.ok.niceToString()}
        </button>
      </div>
    </Modal>
  )
}
namespace OutlookEventSelectorModal {
  export function selectEvent(config?: OutlookEventSelectorConfig): Promise<ProjectClient.OutlookEvent | undefined> {
    const { title, message, size, dialogClassName, date } = config || {} as OutlookEventSelectorConfig;

    return openModal<ProjectClient.OutlookEvent>(<OutlookEventSelectorModal
      title={title || OutlookEventSelectorMessage.OutlookEvents.niceToString()}
      message={message ?? OutlookEventSelectorMessage.PleaseSelectAnEvent.niceToString()}
      size={size}
      dialogClassName={dialogClassName}
      date={date}
    />);
  };
}

export function OutlookEventSelector(p: {date: DateTime, onEventSelect: (event: Event) => void, onDoubleClickEvent: (event:Event) => void}): React.JSX.Element {
  const [date, setDate] = useState(p.date.toJSDate());
  const [view, setView] = useState<View>(Views.MONTH);
  const [rangeStart, setRangeStart] = useState(p.date.startOf('month').toJSDate());
  const [rangeEnd, setRangeEnd] = useState(p.date.endOf('month').toJSDate());

  const { getNow, localizer, scrollToTime } =
    useMemo(() => {
      Settings.defaultZone = DateTime.local().zoneName!;
      return {
        defaultDate: p.date.toJSDate(),
        getNow: () => DateTime.now().toJSDate(),
        localizer: luxonLocalizer(DateTime),
        scrollToTime: p.date.toJSDate(),
      }
    }, [p.date]);

  const events = useAPI(signal =>
    AzureADAuthenticator.getAccessToken().then(at => ProtocolClient.API.getRangeEvents({ start: DateTime.fromJSDate(rangeStart).toISODate()!, end: DateTime.fromJSDate(rangeEnd).toISODate()!, authToken: at }, signal)
      .then(events => events.map(e => outlookEventToCalendarEvent(e)))),
    [rangeStart, rangeEnd]);

  function handleOnRangeChanged(range: Date[] | { start: Date, end: Date }, view?: View) {
    var r = range as any;
    if (view != null)
      setView(view);
    var newStart = r.start || r.first();
    var newEnd = r.end || r.last();

    if (newStart && newStart != rangeStart)
      setRangeStart(newStart);

    if (newEnd && newEnd != rangeEnd)
      setRangeEnd(newEnd);
  }

  function handleOnNavigate(newDate: Date) {
    setDate(newDate);
  }

  function handleOnEventSelect(event: Event) {
    if (p.onEventSelect)
      p.onEventSelect(event);
  }

  function handleOnDoubleClickEvent(event: Event) {
    if (p.onDoubleClickEvent)
      p.onDoubleClickEvent(event);
  }

  function outlookEventToCalendarEvent(ole: ProjectClient.OutlookEvent): Event {
    return {
      allDay: ole.isFullDay,
      title: ole.subject,
      start: DateTime.fromISO(ole.start).toJSDate(),
      end: DateTime.fromISO(ole.end).toJSDate(),
      resource: ole,
    }
  }

  return (
    <Fragment>
      <div style={{ height: "600px" }}>
        <Calendar
          defaultDate={date}
          getNow={getNow}
          defaultView={view}
          localizer={localizer}
          scrollToTime={scrollToTime}
          events={events}
          onRangeChange={handleOnRangeChanged}
          onNavigate={handleOnNavigate}
          onSelectEvent={handleOnEventSelect}
          onDoubleClickEvent={handleOnDoubleClickEvent}
        />
      </div>
    </Fragment>
  );
}

export default OutlookEventSelectorModal;

export interface OutlookEventSelectorConfig {
  title?: React.ReactNode;
  message?: React.ReactNode;
  size?: BsSize;
  dialogClassName?: string;
  forceShow?: boolean;
  date: DateTime;
}
