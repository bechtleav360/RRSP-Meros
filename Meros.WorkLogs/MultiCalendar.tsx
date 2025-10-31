import * as React from 'react'
import { DateTime } from 'luxon'
import { Calendar } from 'react-widgets-up'
import { EntityControlMessage, JavascriptMessage, MList, newMListElement } from '@framework/Signum.Entities';
import { classes } from '@framework/Globals';
import { IModalProps, openModal } from '@framework/Modals';
import { useForceUpdate } from '@framework/Hooks';
import { Modal } from 'react-bootstrap';
import "./MultiCalendar.css"
import { WorkLogEntity, WorkLogOperation } from './Meros.WorkLogs';

interface CalendarModalProps extends IModalProps<string[] | undefined> {
  initialDate?: string;
}

function CalendarModal(p: CalendarModalProps,): React.JSX.Element {

  const [show, setShow] = React.useState<boolean>(true)

  const dates = React.useMemo(() => [p.initialDate && DateTime.fromISO(p.initialDate).toISODate()!].notNull(), []);

  const answer = React.useRef<string[] | undefined>(undefined);

  const forceUpdate = useForceUpdate();

  function handleOkClicked() {
    answer.current = dates.map(a => DateTime.fromISO(a).toISODate()!).orderBy(a => a);
    setShow(false);
  }

  function handleCancelClicked() {
    setShow(false);
  }

  function handleOnExited() {
    p.onExited!(answer.current);
  }

  return (
    <Modal onHide={handleCancelClicked} show={show} className="kalendar-modal" onExited={handleOnExited}>
      <div className="modal-header">
        <h5 className="modal-title">{WorkLogEntity.operationInfo(WorkLogOperation.CloneForDates).niceName}</h5>
        <button type="button" className="btn-close" data-dismiss="modal" aria-label={EntityControlMessage.Close.niceToString()} onClick={handleCancelClicked}/>
      </div>
      <div className="modal-body">
        <MultiCalendar dates={dates} onChange={() => forceUpdate()} />
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-primary sf-entity-button sf-ok-button" onClick={handleOkClicked} disabled={dates.length == 0} aria-disabled={dates.length == 0}>
          {JavascriptMessage.ok.niceToString()}
        </button>
        <button type="button" className="btn btn-tertiary sf-entity-button sf-close-button" onClick={handleCancelClicked}>
          {JavascriptMessage.cancel.niceToString()}
        </button>
      </div>
    </Modal>
  );
}

namespace CalendarModal {
  export function show(initialDate: string | undefined): Promise<string[] | undefined> {
    return openModal<string[] | undefined>(<CalendarModal initialDate={initialDate} />);
  }
}

export default CalendarModal;

interface MultiCalendarProps {
  dates: string[];
  onChange: () => void;
}

export function MultiCalendar(p: MultiCalendarProps): React.JSX.Element {
  const [currentDate, setCurrentDate] = React.useState(() => p.dates.length == 0 ? undefined : DateTime.fromISO(p.dates[0]).toJSDate());
  return (
    <div className="sp-multi-kalendar">
      <Calendar
        currentDate={currentDate} onCurrentDateChange={date => setCurrentDate(date)}
        renderDay={({ date, label }) => {
          var dateStr = DateTime.fromJSDate(date).toISODate()!;

          var today = dateStr == DateTime.local().toISODate()!;

          var selected = p.dates.firstOrNull(date => date == dateStr);

          function handleClick() {
            if (selected)
              p.dates.remove(selected);
            else
              p.dates.push(dateStr);

            p.onChange();
          }
          return (
            <div className="sp-multi-day" onClick={handleClick}>
              <div className={ classes(selected && "selected", today && "today")}>
                <span>{label}</span>
              </div>
            </div>
          );
        }}/>
      <strong>{p.dates.length}</strong> Tag{p.dates.length ? "en" : ""} gewählt
    </div>
  );
}
