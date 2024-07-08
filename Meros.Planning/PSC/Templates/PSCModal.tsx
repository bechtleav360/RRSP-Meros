import React from "react";
import { IModalProps, openModal } from "../../../../Framework/Signum/React/Modals";
import { Modal } from 'react-bootstrap';
import MessageModal from "../../../../Framework/Signum/React/Modals/MessageModal";
import { JavascriptMessage } from "@framework/Signum.Entities";
import { IHasChanges } from "../../../../Framework/Signum/React/TypeContext";

interface PSCModalProps extends IModalProps<undefined> {
  title: string;
  message: (ref: React.Ref<IHasChanges>) => React.ReactElement
}

function PSCModal(p: PSCModalProps): React.JSX.Element {

  const [show, setShow] = React.useState(true);

  var ref = React.useRef<IHasChanges>(null);

  async function handleCancelClicked() {

    if (ref.current?.entityHasChanges && ref.current.entityHasChanges()) {
      var val = await MessageModal.show({
        style: "warning", title: JavascriptMessage.loseCurrentChanges.niceToString(),
        message: JavascriptMessage.loseCurrentChanges.niceToString(),
        buttons: "yes_cancel"
      });

      if (val == "cancel")
        return;
    }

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
        {p.message(ref)}
      </div>
    </Modal>
  );
}
namespace PSCModal {
  export function show(title: string, message: (ref: React.Ref<IHasChanges>) => React.ReactElement): Promise<null> {
    return openModal(<PSCModal title={title} message={message} />).then(a => Promise.resolve(null));
  }
}

export default PSCModal;
