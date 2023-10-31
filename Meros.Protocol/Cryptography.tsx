import * as React from 'react'
import { Lite } from '@framework/Signum.Entities';
import AutoLineModal from '@framework/AutoLineModal';
import { API } from './ProtocolClient';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import MessageModal from '@framework/Modals/MessageModal';
import { useAPI, useAPIWithReload, useDocumentEvent, useForceUpdate } from '@framework/Hooks';
import { IBinding } from '@framework/Reflection';
import { FormGroup, PasswordLine, StyleContext, TypeContext } from '@framework/Lines';
import { ProjectEntity } from '../Meros.Project/Meros.Project';
import { ProtocolMessage } from './Meros.Protocol';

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

export const encode = (data: string): Uint8Array => {
  const encoder = new TextEncoder()
  return encoder.encode(data)
}

const decode = (bytestream: Uint8Array) : string => {
  const decoder = new TextDecoder()
  return decoder.decode(bytestream)
}


export const pack = (buffer: ArrayBuffer) => {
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


export const cryptoKeyCache = new Map<number, Promise<CryptoKey | null>>();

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
      <FontAwesomeIcon icon="lock-open" title={ProtocolMessage.RemovePasswordAndLockAgain.niceToString()} />
    </button>);

  return <button
    className="btn btn-sm btn-secondary"
    onClick={() => { setPassword(p.project); }}>
    <FontAwesomeIcon icon="lock" title={ProtocolMessage.UnlockEncryptedContent.niceToString()} />
  </button>;
}

export function LockedIcon() {
  return <FontAwesomeIcon icon="lock" title={ProtocolMessage.UnlockEncryptedContent.niceToString()} />;
}

export function LockedLine(p: {ctx: StyleContext, project: Lite<ProjectEntity>}) {
  return (<FormGroup ctx={p.ctx} >
    {() => <button
      className="btn btn-sm btn-secondary me-1"
      onClick={() => { setPassword(p.project); }}>
      <FontAwesomeIcon icon="lock" title={ProtocolMessage.UnlockEncryptedContent.niceToString()} />
    </button>}
  </FormGroup>);
}

export function UnlockedButton(p: { project: Lite<ProjectEntity> }) {
  return (<button
    className="sf-line-button input-group-text"
    onClick={() => { clearPassword(p.project); }}>
    <FontAwesomeIcon icon="lock-open" title={ProtocolMessage.RemovePasswordAndLockAgain.niceToString()} />
  </button>);
}

export function DecryptCtx<T extends string | undefined | null>(p: {
  ctx: TypeContext<T>,
  encryptedProject: Lite<ProjectEntity> | null,
  children: (opts: { isLoading: boolean, ctx?: TypeContext<T>, isEncryped: boolean }) => React.ReactElement
}) {

  const forceUpdate = useForceUpdate();
  var cryptoKey = useCryptoKey(p.encryptedProject);
  var val = useAPI(() => p.ctx.value == null || cryptoKey == null ? Promise.resolve(null) : decryptData(cryptoKey, p.ctx.value), [p.ctx.value, cryptoKey], {avoidReset : true});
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
      p.ctx.frame?.execute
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

