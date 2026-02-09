import * as React from 'react'
import { DateTime } from 'luxon'
import { Modal } from 'react-bootstrap'
import { WorkLogMessage } from '../Meros.WorkLogs';
import MessageModal from '@framework/Modals/MessageModal';
import { WorkLogsClient } from '../WorkLogsClient';
import { IModalProps, openModal } from '@framework/Modals';
import { JavascriptMessage } from '@framework/Signum.Entities';
import TextArea from '@framework/Components/TextArea';
import { softCast } from '@framework/Globals';
import { FontAwesomeIcon } from '@framework/Lines';
import { useVersion } from '@framework/Hooks';


interface TeamsImporterModalProps extends IModalProps<boolean | undefined> {
}

export function TeamsImporterModal(p: TeamsImporterModalProps): React.ReactElement {

  const [show, setShow] = React.useState(true);
  const answerRef = React.useRef<boolean | undefined>(undefined);

  const [jsonText, setJsonText] = React.useState<string>("");

  const dates = React.useMemo(() => {
    if (jsonText.trim() == "")
      return null;

    try {
      var json = JSON.parse(jsonText);

      var logs: string[] = json.messages.map((a: any) => a.properties["call-log"]);

      if (logs.length == 0)
        throw new Error("No CallLogs found!");

      var values = logs.map<LocalStorageCall>(a => {
        var call = JSON.parse(a);

        return ({
          callId: call.callId,
          startTime: call.startTime,
          endTime: call.endTime,
          callState: call.callState,
          participants: [call.originator, call.target, ...(call.participants ?? [])].distinctBy(a => a)
        });
      });

      return values.groupBy(a => DateTime.fromISO(a.startTime).toISODate()!);
    } catch (e) {
      return e as Error;
    }
  }, [jsonText]);

  const [keysVersion, updateKeysVersion] = useVersion();

  var alreadyKeys = React.useMemo(() => {
    var keys = [];
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const key = localStorage.key(i);
      if (key && key.startsWith("teamsCalls-")) {
        keys.push(key);
      }
    }
    return keys;
  }, [keysVersion]);

  function handleDeleteClick() {
    alreadyKeys.forEach(k => localStorage.removeItem(k));
    updateKeysVersion();
  }

  function handleOkClicked() {


    if (Array.isArray(dates))
      dates.forEach(a => localStorage.setItem("teamsCalls-" + a.key, JSON.stringify(a.elements)));
    else
      throw new Error("Unexpected");

    answerRef.current = true;
    setShow(false);
  }

  function handleCancelClicked() {
    setShow(false);
  }

  function handleOnExited() {
    p.onExited!(answerRef.current);
  }

  return (
    <Modal onHide={handleCancelClicked} show={show} className="message-modal" onExited={handleOnExited}>
      <div className="modal-header">
        <h5 className="modal-title">Important Question</h5>
        <button type="button" className="btn-close" data-dismiss="modal" aria-label="Close" onClick={handleCancelClicked} />
      </div>
      <div className="modal-body">
        <p>Unfortunatelly Microsoft's API to import Teams Calls doesn't work with <a href="https://learn.microsoft.com/en-us/graph/api/callrecords-callrecord-get?view=graph-rest-1.0&tabs=http" target="_blank">delegated permissions</a> :(</p>
        <p>But there is a HACK!!:</p>
        <ol>
          <li>Go to <a href="https://teams.microsoft.com/v2/" target="_blank">Teams PWA</a></li>
          <li>Press <kbd>F12</kbd> (or <kbd>Ctrl + Shift + I</kbd>) to open Developer Tools</li>
          <li>Go to Application tab, Storage and press <kbd>Clean site data</kbd></li>
          <li>Go to tab <kbd>Network</kbd> and in filter write <code>https://teams.microsoft.com/api/chatsvc/emea/v1/users/ME/conversations/48%3Acalllogs/messages?view=msnp24Equivalent|supportsMessageProperties&pageSize=200</code></li>
          <li>Refresh the tab and log-in again</li>
          <li>Once you see the requests, click in <kbd>Response</kbd> tab</li>
          <li>Copy the whole thing and paste it below</li>
        </ol>
        <TextArea value={jsonText} className="form-control" onChange={e => setJsonText(e.currentTarget.value)} placeholder="Paste response from 'messages?messagePageSize=200' request here" />
        {dates == null ? null :
          dates instanceof Error ? <div className="alert alert-danger">{dates.name}: {dates.message}</div> :
            Array.isArray(dates) ? <div className="alert alert-success">
            Congratulations! This calls will be stored in <code>localStorage</code>:
            <ul>
              {dates.map(a => <li key={a.key}>{a.key}: {a.elements.length} calls</li>)}
            </ul>
            </div>
              : <div className="alert alert-danger">Unexpected</div>
        }
      </div>
      <div className="modal-footer">
        {alreadyKeys.length > 0 && < button type="button" className="btn btn-sm btn-outline-danger sf-entity-button me-auto" onClick={handleDeleteClick} title={alreadyKeys.orderBy(a => a).join("\n")}>
          <FontAwesomeIcon aria-hidden={true} icon="trash" /> Delete all Calls ({alreadyKeys.length} days)
        </button>
        }
        <button className="btn btn-primary sf-entity-button sf-ok-button" onClick={handleOkClicked} aria-disabled={!Array.isArray(dates)} disabled={!Array.isArray(dates)}>
          {JavascriptMessage.ok.niceToString()}
        </button>
        <button type="button" className="btn btn-tertiary sf-entity-button sf-close-button" onClick={handleCancelClicked}>
          {JavascriptMessage.cancel.niceToString()}
        </button>
      </div>
    </Modal>
  );
}

export namespace TeamsImporterModal {
  export function show(): Promise<boolean | undefined> {
    return openModal<boolean | undefined>(<TeamsImporterModal />);
  }
}

export interface LocalStorageCall {
  callId: string;
  startTime: string;
  endTime: string;
  callState: string;
  participants: (string | null)[];
}
