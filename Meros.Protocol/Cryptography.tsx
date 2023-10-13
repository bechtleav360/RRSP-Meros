import * as React from 'react'
import { Modal } from 'react-bootstrap'
import { EntityPack, JavascriptMessage, Lite, ModelState } from '@framework/Signum.Entities';
import AutoLineModal from '@framework/AutoLineModal';
import { API } from './ProtocolClient';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import MessageModal from '@framework/Modals/MessageModal';
import { useAPI, useAPIWithReload, useDocumentEvent, useForceUpdate, useStateWithPromise } from '@framework/Hooks';
import { IBinding } from '@framework/Reflection';
import { PasswordLine, TypeContext } from '@framework/Lines';
import { IModalProps, openModal } from '@framework/Modals';
import { LoginAuthMessage } from '@extensions/Signum.Authorization/Signum.Authorization';
import { classes, Dic } from '@framework/Globals';
import { fetchEntities } from '@framework/Finder';
import { ProjectEntity, ProjectMessage } from '../Meros.Project/Meros.Project';
import { MeetingProtocolEntity, ProtocolMessage, ProtocolPointEntity } from './Meros.Protocol';

 export async function getWebCryptoKey(pass: string): Promise<CryptoKey> {
  var encoded = await crypto.subtle.digest({ name: "SHA-256" }, encode(pass));
  var key = await window.crypto.subtle.importKey("raw", encoded, { name: "AES-CBC" }, false, ["encrypt", "decrypt"]);
  return key;
}

export async function encryptData(key: CryptoKey, data: string, vector?: Uint8Array): Promise<string> {
  vector = vector ?? crypto.getRandomValues(new Uint8Array(16));
  var result = await crypto.subtle. encrypt({ name: "AES-CBC", iv: vector }, key, encode(data));

  var packedResult = JSON.stringify({
    cipher: pack(result),
    iv: pack(vector)
  });

  return packedResult;
}

export function decryptData(key: CryptoKey, encryptedData: string): Promise<string> {
  var json = JSON.parse(encryptedData);
  var cipher = unpack(json.cipher);
  var iv = unpack(json.iv);
  return crypto.subtle.decrypt({ name: "AES-CBC", iv: iv }, key, cipher)
    .then(data => {
      return decode(new Uint8Array(data));
    }, error => {
      debugger;
      throw error;
    });
}

const encode = (data: string): Uint8Array => {
  const encoder = new TextEncoder()
  return encoder.encode(data)
}

const decode = (bytestream: Uint8Array) : string => {
  const decoder = new TextDecoder()
  return decoder.decode(bytestream)
}


const pack = (buffer: ArrayBuffer) => {
  return window.btoa(
    String.fromCharCode.apply(null, new Uint8Array(buffer) as any)
  )
}

const unpack = (packed: string) => {
  const string = window.atob(packed)
  const buffer = new ArrayBuffer(string.length)
  const bufferView = new Uint8Array(buffer)
  for (let i = 0; i < string.length; i++) {
    bufferView[i] = string.charCodeAt(i)
  }
  return buffer
}

export interface EncryptedPair {
  cipher: ArrayBuffer,
  iv: Uint8Array,
}

export function numToUint8Array(num: number) {
  let arr = new Uint8Array(16);

  for (let i = 0; i < 16; i++) {
    arr[i] = num % 256;
    num = Math.floor(num / 256);
  }

  return arr;
}

export function isKeyEmpty(key?: CryptoKey) : boolean {
  return Boolean(key && Object.keys(key).length === 0 && Object.getPrototypeOf(key) === Object.prototype);
}


const cryptoKeyCache = new Map<number, Promise<CryptoKey | null>>();

export function getCryptoKey(project: Lite<ProjectEntity>): Promise<CryptoKey | null> {

  if (cryptoKeyCache.has(project.id! as number))
    return cryptoKeyCache.get(project.id! as number)!;

  var password = window.localStorage.getItem(`passKey${project.id}`);

  var promise = password == null ? Promise.resolve(null) : getWebCryptoKey(decode(new Uint8Array(unpack(password))));

  cryptoKeyCache.set(project.id! as number, promise);

  return promise;
}

export function useCryptoKey(project: Lite<ProjectEntity> | undefined | null): CryptoKey | null | undefined {

  var [cryptoKey, reloadCriptoKey] = useAPIWithReload(() => project == undefined ? Promise.resolve(null): getCryptoKey(project), [project]);

  useDocumentEvent("projectPassword", e => {
    if (project != null && (e as CustomEvent).detail == project.id)
      reloadCriptoKey();
  }, [project]);

  return cryptoKey;
}

export async function setPassword(project: Lite<ProjectEntity>) {

  var password = await AutoLineModal.show({
    type: { name: "string" },
    customComponent: props => <PasswordLine {...props} />,
    modalSize: "md",
    title: <><FontAwesomeIcon icon="lock" />&nbsp;{ProtocolMessage.DataEncryptionPassword.niceToString()} </>,
    label: ProtocolMessage.DataEncryptionPassword.niceToString(),
  });

  if (password == undefined)
    return;

  var key = await getWebCryptoKey(password);
  var secret = await encryptData(key, "==Signum is very cool! :)|=<", numToUint8Array(project.id as number));
  var res = await API.validateProjectSecret({ project: project, secretKey: secret });
  if (!res) {
    await MessageModal.show({
      message: ProtocolMessage.ThePasswordIsNotCorrectPleaseTryAgain.niceToString(),
      style: 'error',
      title: ProtocolMessage.IncorrectPassword.niceToString(),
      buttons: 'ok'
    });

    return;
  }

  window.localStorage.setItem(`passKey${project.id}`, pack(encode(password)));
  cryptoKeyCache.delete(project.id as number);
  document.dispatchEvent(new CustomEvent("projectPassword", { detail: project.id }));
}

async function clearPassword(project: Lite<ProjectEntity>) {
  var result = await MessageModal.show({
    message: ProtocolMessage.DoYouWantToRemoveTheSavedPasswordAndLockContentsAgain.niceToString(),
    style: 'warning',
    title: ProtocolMessage.RemovePasswordAndLockAgain.niceToString(),
    buttons: 'yes_no'
  });
  if (result == 'yes') {
    cryptoKeyCache.delete(project.id as number);
    window.localStorage.removeItem(`passKey${project.id}`);
    document.dispatchEvent(new CustomEvent("projectPassword", { detail: project.id }));
  }
}

export async function getEncryptedSecret(project: Lite<ProjectEntity>) : Promise<string | undefined> {

  var password = await AutoLineModal.show({
    type: { name: "string" },
    customComponent: props => <PasswordLine {...props} />,
    modalSize: "md",
    title: <><FontAwesomeIcon icon="lock" />&nbsp;{ProtocolMessage.DataEncryptionPassword.niceToString()} </>,
    label: ProtocolMessage.DataEncryptionPassword.niceToString(),
  });

  if (password == undefined)
    return Promise.resolve(undefined);

  var key = await getWebCryptoKey(password);
  var secret = await encryptData(key, "==Signum is very cool! :)|=<", numToUint8Array(project.id as number));
  return Promise.resolve(secret);
}

export function LockedContent(p: { project: Lite<ProjectEntity>, unlocked: boolean }) {  

  if (p.unlocked)
    return (<button
      className="btn btn-xs btn-outline-secondary mx-2"
      onClick={() => { clearPassword(p.project); }}>
      <FontAwesomeIcon icon="lock-open" title="Unlocked Encrypted Content" />
    </button>);

  return <button
    className="btn btn-sm btn-secondary"
    onClick={() => { setPassword(p.project); }}>
    <FontAwesomeIcon icon="lock" title="Locked Encrypted Content" />
  </button>;
}

export function DecryptCtx<T extends string | undefined | null>(p: {
  ctx: TypeContext<T>,
  encryptedProject: Lite<ProjectEntity> | null,
  children: (opts: { isLoading: boolean, ctx?: TypeContext<T>, isEncryped: boolean }) => React.ReactElement
}) {

  const forceUpdate = useForceUpdate();
  var cryptoKey = useCryptoKey(p.encryptedProject);
  var val = useAPI(() => p.ctx.value == null || cryptoKey == null ? Promise.resolve(null) : decryptData(cryptoKey, p.ctx.value), [p.ctx.value, cryptoKey]);
  if (p.encryptedProject == null)
    return p.children({ isLoading: false, ctx: p.ctx, isEncryped: false });

  if (cryptoKey === null)
    return p.children({ isLoading: false, ctx: undefined, isEncryped: true });

  if (cryptoKey === undefined || val === undefined)
    return p.children({ isLoading: true, ctx: undefined, isEncryped: true });

  var ctx2 = new TypeContext<T>(p.ctx, undefined, p.ctx.propertyRoute, new EncryptBinding<T>(p.ctx.binding, val as T, async newVal => {
    if (newVal == null)
      p.ctx.binding.setValue(newVal);
    else {
      var encrypted = await encryptData(cryptoKey!, newVal);
      p.ctx.binding.setValue(encrypted as T);
      forceUpdate();
    }
  }));

  return p.children({ isLoading: false, ctx: ctx2, isEncryped: true });

}

export class EncryptBinding<T extends string | undefined | null> implements IBinding<T> {
  binding: IBinding<T>;
  value: T;
  onSetValue: (val: T) => void;
  constructor(binding: IBinding<T>, value: T, onSetValue: (val: T) => void) {
    this.binding = binding;
    this.suffix = binding.suffix;
    this.value = value;
    this.onSetValue = onSetValue;
  }
  getValue(): T {
    return this.value as T;
  }
  setValue(val: T): void {
    return this.onSetValue(val);
  }
  suffix: string;
  getIsReadonly(): boolean {
    return this.binding.getIsReadonly();
  }
  getError(): string | undefined {
    return this.binding.getError();
  }
  setError(value: string | undefined): void {
    return this.binding.setError(value);
  }

}

interface ChangeEncryptionPassModalProps extends IModalProps<EntityPack<ProjectEntity> | null> {
  project: Lite<ProjectEntity>;
}

export function ChangeEncryptionPassModal(p: ChangeEncryptionPassModalProps) {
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
    var res = await API.validateProjectSecret({ project: p.project, secretKey: oldSecret });
    if (!res) {
      await setModelState({ ["oldPassword"]: [ProtocolMessage.ThePasswordIsNotCorrectPleaseTryAgain.niceToString()] });
      resultRef.current = null;
      return;
    }

    var newKey = await getWebCryptoKey(newPassword.current!.value);
    var newSecret = await encryptData(newKey, "==Signum is very cool! :)|=<", numToUint8Array(p.project.id as number));

    var meetingProtocols = await fetchEntities<MeetingProtocolEntity>({
      queryName: MeetingProtocolEntity,
      filterOptions: [{token: MeetingProtocolEntity.token(mp => mp.project), value: p.project}]
    });

    var protocolPoints = await fetchEntities<ProtocolPointEntity>({
      queryName: ProtocolPointEntity,
      filterOptions: [
        { token: ProtocolPointEntity.token(pp => pp.project), value: p.project },
        { token: ProtocolPointEntity.token(pp => pp.meetingProtocol), value: null}
      ]
    });

    async function recrypt(encryptedText: string) {
      var text = await decryptData(oldKey, encryptedText);
      return await encryptData(newKey, text);
    }

    for (var mp of meetingProtocols) {
      for (var ae of mp.agenda) {
        ae.element.description = await recrypt(ae.element.description); 
        ae.element.modified = true;
      }
      for (var pp of mp.protocolPoints) {
        pp.element.description = await recrypt(pp.element.description);
        pp.element.modified = true;
      }
      mp.modified = true;
    }

    for (var point of protocolPoints) {
      point.description = await recrypt(point.description);
      point.modified = true;
    }

    var result = await API.changeProjectCryptoPass({
      project: p.project,
      oldSecretKey: oldSecret,
      newSecretKey: newSecret,
      meetingProtocols: meetingProtocols,
      protocolPoints: protocolPoints
    });
    resultRef.current = result;

    if (result) {
      window.localStorage.setItem(`passKey${p.project.id}`, pack(encode(newPassword.current!.value)));
      cryptoKeyCache.delete(p.project.id as number);
      document.dispatchEvent(new CustomEvent("projectPassword", { detail: p.project.id }));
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
      ["newPassword"]:
        !isSecond ? [] :
          !newPassword.current!.value && !newPassword2.current!.value ? [LoginAuthMessage.PasswordMustHaveAValue.niceToString()] :
            newPassword2.current!.value != newPassword.current!.value ? [LoginAuthMessage.PasswordsAreDifferent.niceToString()] :
              []
    }
  }

  return (
    <Modal show={show} className="message-modal" onExited={handleOnExited} >
      <div className="modal-header">
        <h5 className="modal-title">{ProtocolMessage.ChangeEncryptionPassword.niceToString()}</h5>
        <button type="button" className="btn-close" data-dismiss="modal" aria-label="Close" onClick={handleCloseClicked} />
      </div>
      <div className="modal-body">
        <div className={classes("form-group form-group-sm", error("oldPassword") && "has-error")}>
          <label className="col-form-label col-form-label-sm">{ProtocolMessage.PleaseEnterCurrentEncryptionPassword.niceToString()}</label>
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
        <button className="btn btn-primary sf-close-button" onClick={e => handleChangePasswordClicked(e)}>
          {LoginAuthMessage.ChangePassword.niceToString()}
        </button>
      </div>
    </Modal>
  );
}

ChangeEncryptionPassModal.show = (project: Lite<ProjectEntity>): Promise<EntityPack<ProjectEntity> | null> => {
  return openModal<EntityPack<ProjectEntity> | null>(<ChangeEncryptionPassModal project={project} />);
};
