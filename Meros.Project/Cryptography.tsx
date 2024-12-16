import * as React from 'react'
import { JavascriptMessage, Lite } from '@framework/Signum.Entities';
import AutoLineModal from '@framework/AutoLineModal';
import { Finder } from '@framework/Finder';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import MessageModal from '@framework/Modals/MessageModal';
import { useAPI, useAPIWithReload, useDocumentEvent, useForceUpdate } from '@framework/Hooks';
import { IBinding } from '@framework/Reflection';
import { FormGroup, PasswordLine, StyleContext, TypeContext } from '@framework/Lines';
import { ProjectEntity, ProjectMessage } from './Meros.Project';
import { ProjectClient } from './ProjectClient';

 export async function getWebCryptoKey(pass: string): Promise<CryptoKey> {
  var encoded = await crypto.subtle.digest({ name: "SHA-256" }, encode(pass));
  var key = await window.crypto.subtle.importKey("raw", encoded, { name: "AES-CBC" }, false, ["encrypt", "decrypt"]);
  return key;
}

export async function encryptData(key: CryptoKey, data: string, vector?: Uint8Array): Promise<string> {
  vector = vector ?? crypto.getRandomValues(new Uint8Array(16));
  var result = await crypto.subtle.encrypt({ name: "AES-CBC", iv: vector }, key, encode(data));

  var packedResult = JSON.stringify({
    cipher: pack(result),
    iv: pack(vector)
  });

  return packedResult;
}

export async function decryptData(key: CryptoKey, encryptedData: string, project: Lite<ProjectEntity>): Promise<string> {
  try {
    var json = JSON.parse(encryptedData);
    var cipher = unpack(json.cipher);
    var iv = unpack(json.iv);
    var decrypted = await crypto.subtle.decrypt({ name: "AES-CBC", iv: iv }, key, cipher);
    var data = decode(new Uint8Array(decrypted));
    return data;

  } catch (e) {
    cryptoKeyCache.delete(project.id as number);
    window.localStorage.removeItem(`passKey${project.id}`);
    document.dispatchEvent(new CustomEvent("projectPassword", { detail: project.id }));
    throw ProjectMessage.ThisPasswordIsNoLongerValid.niceToString(); 
  }
}

export const encode = (data: string): Uint8Array => {
  const encoder = new TextEncoder()
  return encoder.encode(data)
}

const decode = (bytestream: Uint8Array) : string => {
  const decoder = new TextDecoder()
  return decoder.decode(bytestream)
}


export const pack = (buffer: ArrayBuffer): string => {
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

export function numToUint8Array(num: number): Uint8Array {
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

const cryptoKeyCache = new Map<number, Promise<CryptoKey | null | "Locked">>();

export function getCryptoKey(project: Lite<ProjectEntity>, initialIsEncrypted?: boolean): Promise<CryptoKey | null | "Locked"> {

  if (cryptoKeyCache.has(project.id! as number))
    return cryptoKeyCache.get(project.id! as number)!;

  var isEncryptedPromise = initialIsEncrypted === undefined ? Finder.inDB(project, ProjectEntity.token(p => p.entity.enableEncryption)) : Promise.resolve(initialIsEncrypted);

  var a = isEncryptedPromise.then<CryptoKey | null | "Locked">(isEncrypted => {
    var password = window.localStorage.getItem(`passKey${project.id}`);

    var promise =
      !isEncrypted ? Promise.resolve(null) :
      password == null ? Promise.resolve("Locked") as Promise<"Locked"> :
        getWebCryptoKey(decode(new Uint8Array(unpack(password))));

    return promise;
  });

  cryptoKeyCache.set(project.id! as number, a);
  return a;
}

export function useCryptoKey(project?: Lite<ProjectEntity>, initialIsEncrypted?: boolean): CryptoKey | null | undefined | "Locked" {

  var [cryptoKey, reloadCriptoKey] = useAPIWithReload(() => project == null ? Promise.resolve("Locked" as const) : getCryptoKey(project, initialIsEncrypted), [project]);

  useDocumentEvent("projectPassword", e => {
    if (project != null && (e as CustomEvent).detail == project.id)
      reloadCriptoKey();
  }, [project]);

  return cryptoKey;
}

export async function setPassword(project: Lite<ProjectEntity>): Promise<void> {

  var password = await AutoLineModal.show({
    type: { name: "string" },
    customComponent: props => <PasswordLine {...props} />,
    modalSize: "md",
    title: <><FontAwesomeIcon icon="lock" />&nbsp;{ProjectMessage.DataEncryptionPassword.niceToString()} </>,
    label: ProjectMessage.DataEncryptionPassword.niceToString(),
  });

  if (password == undefined)
    return;

  var key = await getWebCryptoKey(password);
  var secret = await encryptData(key, "==Signum is very cool! :)|=<", numToUint8Array(project.id as number));
  var res = await ProjectClient.API.validateProjectSecret({ project: project, secretKey: secret });
  if (!res) {
    await MessageModal.show({
      message: ProjectMessage.ThePasswordIsNotCorrectPleaseTryAgain.niceToString(),
      style: 'error',
      title: ProjectMessage.IncorrectPassword.niceToString(),
      buttons: 'ok'
    });

    return;
  }

  setProjectPasswork(project, password);
}

export function setProjectPasswork(project: Lite<ProjectEntity>, password: any): void {
    window.localStorage.setItem(`passKey${project.id}`, pack(encode(password)));
    cryptoKeyCache.delete(project.id as number);
    document.dispatchEvent(new CustomEvent("projectPassword", { detail: project.id }));
}

async function clearPassword(project: Lite<ProjectEntity>) {
  var result = await MessageModal.show({
    message: ProjectMessage.DoYouWantToRemoveTheSavedPasswordAndLockContentsAgain.niceToString(),
    style: 'warning',
    title: ProjectMessage.RemovePasswordAndLockAgain.niceToString(),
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
    title: <><FontAwesomeIcon icon="lock" />&nbsp;{ProjectMessage.DataEncryptionPassword.niceToString()} </>,
    label: ProjectMessage.DataEncryptionPassword.niceToString(),
  });

  if (password == undefined)
    return Promise.resolve(undefined);

  var key = await getWebCryptoKey(password);
  var secret = await encryptData(key, "==Signum is very cool! :)|=<", numToUint8Array(project.id as number));
  return Promise.resolve(secret);
}

export function LockedContent(p: { project: Lite<ProjectEntity>, unlocked: boolean }): React.JSX.Element {  

  if (p.unlocked)
    return (<button
      className="btn btn-xs btn-outline-secondary mx-2"
      onClick={() => { clearPassword(p.project); }}>
      <FontAwesomeIcon icon="lock-open" title={ProjectMessage.RemovePasswordAndLockAgain.niceToString()} />
    </button>);

  return <button
    className="btn btn-sm btn-secondary"
    onClick={() => { setPassword(p.project); }}>
    <FontAwesomeIcon icon="lock" title={ProjectMessage.UnlockEncryptedContent.niceToString()} />
  </button>;
}

export function LockedIcon(): React.JSX.Element {
  return <FontAwesomeIcon icon="lock" title={ProjectMessage.UnlockEncryptedContent.niceToString()} />;
}

export function LockedLine(p: {ctx: StyleContext, project: Lite<ProjectEntity>}): React.JSX.Element {
  return (<FormGroup ctx={p.ctx} >
    {() => <button
      className="btn btn-sm btn-secondary me-1"
      onClick={() => { setPassword(p.project); }}>
      <FontAwesomeIcon icon="lock" title={ProjectMessage.UnlockEncryptedContent.niceToString()} />
    </button>}
  </FormGroup>);
}

export function UnlockedButton(p: { project: Lite<ProjectEntity> }): React.JSX.Element {
  return (<button
    className="sf-line-button input-group-text"
    onClick={() => { clearPassword(p.project); }}>
    <FontAwesomeIcon icon="lock-open" title={ProjectMessage.RemovePasswordAndLockAgain.niceToString()} />
  </button>);
}

export function DecryptCtx<T extends string | undefined | null>(p: {
  ctx: TypeContext<T>,
  project: Lite<ProjectEntity>,
  children: (opts: { isLoading: boolean, ctx?: TypeContext<T>, isEncryped: boolean, onBlur?: () => void }) => React.ReactElement,
  onlySetOnBlur?: boolean
}): React.ReactElement {

  const [decrypted, setDecrypted] = React.useState<string | null | undefined>(undefined);

  var cryptoKey = useCryptoKey(p.project);

  React.useEffect(() => {

    if (cryptoKey == null || p.ctx.value == null) {
      setDecrypted(p.ctx.value ? p.ctx.value : null);
    }
    else if (cryptoKey == 'Locked') {
      setDecrypted(null);
    }
    else {
      decryptData(cryptoKey, p.ctx.value, p.project).then(v => setDecrypted(v));
    }
  }, [p.ctx.value, cryptoKey]);

  if (cryptoKey === undefined || decrypted === undefined)
    return p.children({ isLoading: true, ctx: undefined, isEncryped: true });

  if (cryptoKey === null)
    return p.children({ isLoading: false, ctx: p.ctx, isEncryped: false});

  if (cryptoKey === "Locked")
    return p.children({ isLoading: false, ctx: undefined, isEncryped: true });

  async function handleOnBlur(newValue?: string | null) {
    if ((newValue || decrypted) && cryptoKey && cryptoKey != "Locked") {
      var encrypted = await encryptData(cryptoKey!, newValue ?? decrypted!);
      p.ctx.binding.setValue(encrypted as T);
    }
  }

  var ctx2 = new TypeContext<T>(p.ctx, undefined, p.ctx.propertyRoute, new EncryptBinding<T>(p.ctx.binding, decrypted as T, async newVal => {
    if (!p.onlySetOnBlur)
      handleOnBlur(newVal);
    setDecrypted(newVal);
  }));

  return p.children({ isLoading: false, ctx: ctx2, isEncryped: true, onBlur: handleOnBlur });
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

  getIsHidden(): boolean {
    return this.binding.getIsHidden();
  }

  setError(value: string | undefined): void {
    return this.binding.setError(value);
  }


}

export function EncryptedProjectStringFormatter(p: {
  data: any,
  ctx?: Finder.CellFormatterContext,
  multiLine?: boolean,
  projectToken?: string
}): React.JSX.Element {

  var isEncrypted = p.ctx?.row.columns[p.ctx.columns.indexOf((p.projectToken ? p.projectToken : "Project") + ".EnableEncryption")] as boolean;

  var project = p.ctx?.row.columns[p.ctx.columns.indexOf(p.projectToken ?? "Project")] as Lite<ProjectEntity>;
  var cryptoKey = useCryptoKey(project, isEncrypted);
  var decryptedData = useAPI(() => p.data == null || p.ctx == null || cryptoKey == null || !isEncrypted || cryptoKey == "Locked" ? Promise.resolve(null) : 
    decryptData(cryptoKey, p.data, project), [p.data, cryptoKey]);

  if (cryptoKey === undefined || decryptedData === undefined)
    return <div>{JavascriptMessage.loading.niceToString()}</div>;

  if (!isEncrypted)
    return (<span >{p.data}</span>);

  if (cryptoKey === "Locked")
    return <LockedContent project={project} unlocked={false} />;

  return (<div style={{ display: 'flex', alignItems: "baseline" }} >
    <LockedContent project={project} unlocked={true} />
    {p.multiLine ? <p>{decryptedData}</p> : <span>{decryptedData}</span>}
  </div>);
}

