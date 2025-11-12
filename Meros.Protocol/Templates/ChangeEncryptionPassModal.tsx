import * as React from 'react';
import { Modal } from 'react-bootstrap';
import { EntityControlMessage, EntityPack, Lite, ModelState } from '@framework/Signum.Entities';
import { useStateWithPromise } from '@framework/Hooks';
import { IModalProps, openModal } from '@framework/Modals';
import { LoginAuthMessage } from '@extensions/Signum.Authorization/Signum.Authorization';
import { classes, Dic } from '@framework/Globals';
import { Finder } from '@framework/Finder';
import { ProjectEntity, ProjectMessage } from '../../../Meros/Meros.Project/Meros.Project';
import { decryptData, encode, encryptData, getWebCryptoKey, numToUint8Array, pack, setProjectPassword } from '../../../Meros/Meros.Project/Cryptography';
import { ProjectClient } from '../../../Meros/Meros.Project/ProjectClient';
import { ProtocolClient } from '../ProtocolClient';
import { MeetingProtocolEntity, ProtocolPointEntity } from '../Meros.Protocol';

interface ChangeEncryptionPassModalProps extends IModalProps<EntityPack<ProjectEntity> | null> {
    project: Lite<ProjectEntity>;
}

function ChangeEncryptionPassModal(p: ChangeEncryptionPassModalProps): React.JSX.Element {
  const [modelState, setModelState] = useStateWithPromise<ModelState | undefined>(undefined);

  const [show, setShow] = React.useState(true);
  const resultRef = React.useRef<EntityPack<ProjectEntity> | null>(null);

  var oldPassword = React.useRef<HTMLInputElement>(null);
  var newPassword = React.useRef<HTMLInputElement>(null);
  var newPassword2 = React.useRef<HTMLInputElement>(null);

  function handleCloseClicked() {
    setShow(false);
  }

  function handleOnExited() {
    p.onExited!(resultRef.current);
  }

  async function handleChangePasswordClicked(e: React.MouseEvent) {
    e.preventDefault();

    var ms = await setModelState({ ...validateOldPassword(), ...validateNewPassword(true) });
    if (ms && Dic.getValues(ms).some(array => array.length > 0)) {
      resultRef.current = null;
      return;
    }

    var oldKey = await getWebCryptoKey(oldPassword.current!.value);
    var oldSecret = await encryptData(oldKey, "==Signum is very cool! :)|=<", numToUint8Array(p.project.id as number));
    var res = await ProjectClient.API.validateProjectSecret({ project: p.project, secretKey: oldSecret });
    if (!res) {
      await setModelState({ ["oldPassword"]: [ProjectMessage.ThePasswordIsNotCorrectPleaseTryAgain.niceToString()] });
      resultRef.current = null;
      return;
    }

    var newKey = await getWebCryptoKey(newPassword.current!.value);
    var newSecret = await encryptData(newKey, "==Signum is very cool! :)|=<", numToUint8Array(p.project.id as number));

    var meetingProtocols = await Finder.fetchEntities<MeetingProtocolEntity>({
      queryName: MeetingProtocolEntity,
      filterOptions: [{ token: MeetingProtocolEntity.token(mp => mp.domain), value: p.project }]
    });

    var protocolPoints = await Finder.fetchEntities<ProtocolPointEntity>({
      queryName: ProtocolPointEntity,
      filterOptions: [
        { token: ProtocolPointEntity.token(pp => pp.domain), value: p.project },
      ]
    });

    async function recrypt(encryptedText: string) {
      var text = await decryptData(oldKey, encryptedText, p.project);
      return await encryptData(newKey, text);
    }

    for (var mp of meetingProtocols) {
      for (var ae of mp.agenda) {
        ae.element.description = await recrypt(ae.element.description);
        ae.element.modified = true;
      }
      mp.modified = true;
    }

    for (var point of protocolPoints) {
      point.description = await recrypt(point.description);
      point.modified = true;
    }

    var result = await ProtocolClient.API.changeProjectCryptoPass({
      project: p.project,
      oldSecretKey: oldSecret,
      newSecretKey: newSecret,
      meetingProtocols: meetingProtocols,
      protocolPoints: protocolPoints,
    });
    resultRef.current = result;

    if (result) {
      setProjectPassword(p.project, newPassword.current!.value);
      setShow(false);
    }
  }

  function error(field: string): string | undefined {
    var ms = modelState;

    return ms && ms[field] && ms[field].length > 0 ? ms[field][0] : undefined;
  }

  function handleOldPasswordBlur(event: React.SyntheticEvent<any>) {
    setModelState({ ...modelState, ...validateOldPassword() });
  }

  function handleNewPasswordBlur(event: React.SyntheticEvent<any>) {
    setModelState({ ...modelState, ...validateNewPassword(event.currentTarget == newPassword2!.current) });
  }

  function validateOldPassword(): ModelState {

    return {
      ["oldPassword"]: oldPassword.current!.value ? [] : [LoginAuthMessage.PasswordMustHaveAValue.niceToString()]
    };
  }

  function validateNewPassword(isSecond: boolean) {
    return {
      ["newPassword"]: !isSecond ? [] :
        !newPassword.current!.value && !newPassword2.current!.value ? [LoginAuthMessage.PasswordMustHaveAValue.niceToString()] :
          newPassword2.current!.value != newPassword.current!.value ? [LoginAuthMessage.PasswordsAreDifferent.niceToString()] :
            []
    };
  }

  return (
    <Modal show={show} className="message-modal" onExited={handleOnExited}>
      <div className="modal-header">
        <h5 className="modal-title">{ProjectMessage.ChangeEncryptionPassword.niceToString()}</h5>
        <button type="button" className="btn-close" data-dismiss="modal" aria-label={EntityControlMessage.Close.niceToString()} onClick={handleCloseClicked} />
      </div>
      <div className="modal-body">
        <div className={classes("form-group form-group-sm", error("oldPassword") && "has-error")}>
          <label className="col-form-label col-form-label-sm">{ProjectMessage.PleaseEnterCurrentEncryptionPassword.niceToString()}</label>
          <div>
            <input type="password" className="form-control form-control-sm" id="currentPassword" ref={oldPassword} onBlur={handleOldPasswordBlur} />
            {error("oldPassword") && <span className="help-block has-error text-danger">{error("oldPassword")}</span>}
          </div>
        </div>
        <div className={classes("form-group form-group-sm", error("newPassword") && "has-error")}>
          <label className="col-form-label col-form-label-sm">{LoginAuthMessage.EnterTheNewPassword.niceToString()}</label>
          <div>
            <input type="password" className="form-control form-control-sm" id="newPassword" ref={newPassword} onBlur={handleNewPasswordBlur} />
            {error("newPassword") && <span className="help-block has-error text-danger">{error("newPassword")}</span>}
          </div>
        </div>
        <div className={classes("form-group form-group-sm", error("newPassword") && "has-error")}>
          <label className="col-form-label col-form-label-sm">{LoginAuthMessage.ConfirmNewPassword.niceToString()}</label>
          <div>
            <input type="password" className="form-control form-control-sm" id="newPassword2" ref={newPassword2} onBlur={handleNewPasswordBlur} />
            {error("newPassword") && <span className="help-block has-error text-danger">{error("newPassword")}</span>}
          </div>
        </div>
      </div>
      <div className="modal-footer">
        <button type="button" className="btn btn-primary sf-close-button" onClick={e => handleChangePasswordClicked(e)}>
          {LoginAuthMessage.ChangePassword.niceToString()}
        </button>
      </div>
    </Modal>
  );
}
namespace ChangeEncryptionPassModal {
  export function show(project: Lite<ProjectEntity>): Promise<EntityPack<ProjectEntity> | null> {
    return openModal<EntityPack<ProjectEntity> | null>(<ChangeEncryptionPassModal project={project} />);
  }
}

export default ChangeEncryptionPassModal;
