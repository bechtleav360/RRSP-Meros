import React from "react";
import { IModalProps, openModal } from "../../../../Framework/Signum/React/Modals";
import { Modal } from 'react-bootstrap';

interface PSCModalProps extends IModalProps<undefined> {
  title: string;
  message: React.ReactElement
}

export function PSCModal(p: PSCModalProps) {

  const [show, setShow] = React.useState(true);

  function handleCancelClicked() {
    setShow(false);
  }

  function handleOnExited() {
    p.onExited!(undefined);
  }

  return (
    <Modal onHide={handleCancelClicked} show={show} className="message-modal" size="xl" onExited={handleOnExited}>
      <div className="modal-header">
        <h4 className="modal-title">
          {p.title}
        </h4>
        <button type="button" className="btn-close" data-dismiss="modal" aria-label="Close" onClick={handleCancelClicked} />
      </div>
      <div className="modal-body">
        {p.message}
      </div>
    </Modal>
  );
}

PSCModal.show = (title: string, message: React.ReactElement): Promise<null> => {
  return openModal(<PSCModal title={title} message={message} />).then(a => Promise.resolve(null));
} 
