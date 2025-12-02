import { IModalProps, openModal } from "@framework/Modals";
import { ProjectEntity } from "../../Meros.Project/Meros.Project";
import { JavascriptMessage, Lite, getToString } from "@framework/Signum.Entities";
import React from "react";
import { useAPI, useInterval } from "@framework/Hooks";
import { TasksClient } from "../TasksClient";
import { Modal } from 'react-bootstrap'
import ProgressBar from '@framework/Components/ProgressBar';
import { TaskMessage } from "../Meros.Tasks";
import { SynchronizationClient } from "../SynchronizationClient";

interface ProgressModalProps extends IModalProps<boolean | undefined> {
  project: Lite<ProjectEntity>;
  closeRef?: React.RefObject<{ close: () => void } | null>;
}

export function ProgressModal(p: ProgressModalProps): React.JSX.Element {

  const [show, setShow] = React.useState(true);
  const answerRef = React.useRef<boolean | undefined>(undefined);

  const tick = useInterval(200, 1, a => a + 1);

  const state = useAPI(() => SynchronizationClient.API.getSyncState(p.project.id!).then(ss => ss ?? null), [tick], { avoidReset: true });

  React.useImperativeHandle(p.closeRef, () => ({
    close: () => setShow(false)
  }), []);

  React.useEffect(() => {
    if (state === null && p.closeRef == null) {
      setShow(false);
    }
  }, [state])

  function handleOnExited() {
    p.onExited!(answerRef.current);
  }

  function handleCancelClick() {
    TasksClient.API.cancelSync(p.project.id!);
  }

  return (
    <Modal show={show} className="message-modal" onExited={handleOnExited}>
      <div className="modal-header">
        <h5 className="modal-title">{TaskMessage.Synchronizing0WithTFS.niceToString(getToString(p.project))}</h5>
      </div>
      <div className="modal-body">
        {state && <ProgressBar value={state.taskCount <= 0 ? null : state.taskPos! / state.taskCount!}
          color="primary"
          striped={state.taskCount <= 0}
          animated={state.taskCount <= 0}
          message={state.taskCount <= 0 ? null : `${state.taskPos!} / ${state.taskCount!}`}
        />}
        {state && <div style={{ textAlign: "center" }}>{state.lastAction}</div>}
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-warning sf-close-button" onClick={handleCancelClick}>
          {JavascriptMessage.cancel.niceToString()}
        </button>
      </div>
    </Modal>
  );
}

export namespace ProgressModal {
  export function show (project: Lite<ProjectEntity>, closeRef?: React.RefObject<{ close: () => void } | null>): Promise<boolean | undefined> {
    return openModal<boolean | undefined>(<ProgressModal project={project} closeRef={closeRef} />);
  }
}
