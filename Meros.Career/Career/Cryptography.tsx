import * as React from 'react'
import { EntityPack, JavascriptMessage, Lite, NormalControlMessage, getMixin, getToString, is } from '@framework/Signum.Entities';
import AutoLineModal from '@framework/AutoLineModal';
import { Finder } from '@framework/Finder';
import { Navigator } from '@framework/Navigator';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import MessageModal from '@framework/Modals/MessageModal';
import { useAPI, useAPIWithReload, useDocumentEvent, useForceUpdate, useWindowEvent } from '@framework/Hooks';
import { GraphExplorer, IBinding } from '@framework/Reflection';
import { FormGroup, PasswordLine, StyleContext, TypeContext } from '@framework/Lines';
import { RetryFilter, ajaxGet, ajaxPost } from '@framework/Services';
import { UserEntity, UserOperation } from '@extensions/Signum.Authorization/Signum.Authorization';
import { isPermissionAuthorized, toAbsoluteUrl } from '@framework/AppContext';
import ErrorModal from '@framework/Modals/ErrorModal';
import { ChangeGlobalKeyModel, SalaryRangeEntity, UserCareerMessage, UserCareerMixin, UserCareerOperation, UserCareerPermission } from '../Meros.Career';
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient';
import { EntityOperationContext, Operations } from '@framework/Operations';
import { EntityOperations } from '@framework/Operations/EntityOperations';
import { ProtocolEntity, ProtocolType } from '../Protocol/Meros.Career.Protocol';

export namespace Cryptography {
  export async function getWebCryptoKey(pass: string): Promise<CryptoKey> {
    const encoded = await crypto.subtle.digest({ name: "SHA-256" }, encode(pass));
    const key = await window.crypto.subtle.importKey("raw", encoded, { name: "AES-CBC" }, false, ["encrypt", "decrypt"]);
    return key;
  }

  export async function encryptData(key: CryptoKey, data: string): Promise<string> {
    const vector = crypto.getRandomValues(new Uint8Array(16));
    const result = await crypto.subtle.encrypt({ name: "AES-CBC", iv: vector }, key, encode(data));

    const packedResult = JSON.stringify({
      cipher: pack(result),
      iv: pack(vector)
    } satisfies EncryptedPair);

    return packedResult;
  }

  export async function decryptData(key: CryptoKey, encryptedData: string, keyNameForError: string): Promise<string> {
    try {
      const json = JSON.parse(encryptedData) as EncryptedPair;
      const cipher = unpack(json.cipher);
      const iv = unpack(json.iv);
      const decrypted = await crypto.subtle.decrypt({ name: "AES-CBC", iv: iv }, key, cipher);
      const data = decode(new Uint8Array(decrypted));
      return data;
    } catch (e) {
      if ((e as Error).name == "OperationError")
        throw new Error("Invalid " + keyNameForError);

      throw e;
    }
  }

  export interface EncryptedPair {
    cipher: string,
    iv: string,
  }

  function encode(data: string): Uint8Array {
    const encoder = new TextEncoder()
    return encoder.encode(data)
  }

  function decode(bytestream: Uint8Array): string {
    const decoder = new TextDecoder()
    return decoder.decode(bytestream)
  }

  function pack(buffer: ArrayBuffer): string {
    return window.btoa(
      String.fromCharCode.apply(null, new Uint8Array(buffer) as any)
    )
  }

  function unpack(packed: string): ArrayBuffer {
    const string = window.atob(packed)
    const buffer = new ArrayBuffer(string.length)
    const bufferView = new Uint8Array(buffer)
    for (let i = 0; i < string.length; i++) {
      bufferView[i] = string.charCodeAt(i)
    }
    return buffer
  }


  let promiseGlobalKey: Promise<CryptoKey | null> | undefined;
  export function useGlobalKey(askIfNeeded: boolean): CryptoKey | null | undefined | "not-allowed" {
    const forceUpdate = useForceUpdate();

    useDocumentEvent("globalKey", e => {
      promiseGlobalKey = undefined;
      forceUpdate();
    }, []);

    var result = useAPI<CryptoKey | null | "not-allowed">(() => {
      if (!isPermissionAuthorized(UserCareerPermission.ShowGlobalKey))
        return "not-allowed";

      return promiseGlobalKey ??= tryAutoGlobalKey();
    }, [globalKey]);

    React.useEffect(() => {

      if (askIfNeeded && result === null) {
        askGlobalKey();
      }

    }, [askIfNeeded, result]);

    return result;
  }

  async function tryAutoGlobalKey(): Promise<CryptoKey | null> {
    try {

      if (globalKey)
        return globalKey;

      let password = window.localStorage.getItem(`globalKey`);
      if (password == null)
        return null;

      const encryptedAppName = await API.getEncryptedApplicationName();

      if (encryptedAppName == null)
        throw new Error("GlobalKey is not set");

      var key = await getWebCryptoKey(password);
      var data = await decryptData(key, encryptedAppName, "globalKey");
      if (data != ApplicationName)
        throw new Error("Invalid Application name");

      window.localStorage.setItem(`globalKey`, password);
      document.dispatchEvent(new CustomEvent("globalKey"));
      globalKey = key;

      return key;
    } catch (e) {
      console.error(e);
      window.localStorage.removeItem(`globalKey`);
      document.dispatchEvent(new CustomEvent("globalKey"));
      return null;
    }
  }



  export let globalKey: CryptoKey | null;
  export async function askGlobalKey(): Promise<undefined> {

    if (!isPermissionAuthorized(UserCareerPermission.ShowGlobalKey))
      return;

    if (globalKey)
      return;

    const encryptedAppName = await API.getEncryptedApplicationName();

    if (encryptedAppName == null)
      throw new Error("GlobalKey is not set");

    const password = await AutoLineModal.show({
      message: UserCareerMessage.PleaseIntroduceGlobalKey.niceToString(),
      title: <span>
        <span className="fa-layers fa-fw icon">
          <FontAwesomeIcon icon={["fas", "earth-america"]} color="gray" />
          <FontAwesomeIcon icon={["fas", "key"]} transform="shrink-3 down-5 right-8" color="gold" />
        </span> {UserCareerMessage.GlobalKey.niceToString()}</span>,
      customComponent: alp => <PasswordLine {...alp} />,
      type: { name: "string" },
      modalSize: "xs",
    });

    if (password == null)
      return;

    var key = await getWebCryptoKey(password);
    var data = await decryptData(key, encryptedAppName, "globalKey");
    if (data != ApplicationName)
      throw new Error("Invalid Application name");

    window.localStorage.setItem(`globalKey`, password);
    document.dispatchEvent(new CustomEvent("globalKey"));
    globalKey = key;
  }

  const ApplicationName = "ReNew for Everyone!";


  async function getChangeModel(encryptedAppName: string | null): Promise<ChangeGlobalKeyModel | null> {
    let model: ChangeGlobalKeyModel | undefined = ChangeGlobalKeyModel.New();

    while (true) {
      model = await Navigator.view(model, { modalSize: "md" });

      if (!model)
        return null;

      try {

        if (model.newGlobalKey != model.newGlobalKey2)
          throw new Error("New GlobalKey do not match");

        if (!encryptedAppName)
          return model;


        if (!model.oldGlobalKey)
          throw new Error("Old Global Key not set");

        var key = await Cryptography.getWebCryptoKey(model.oldGlobalKey!);

        var result = await Cryptography.decryptData(key, encryptedAppName, "oldGlobalKey");

        if (result != ApplicationName)
          throw new Error("Invalid Application name check ");

        return model;

      } catch (e) {
        await ErrorModal.showErrorModal(e);
      }
    }
  }

  export async function changeGlobalKey(): Promise<void> {
    const encryptedAppName = await API.getEncryptedApplicationName();
    const model = await getChangeModel(encryptedAppName);

    if (model == null)
      return undefined;

    let userChanges: UserChange[] = [];
    let protocols: ProtocolEntity[] = [];

    const newGlobalKey = await Cryptography.getWebCryptoKey(model.newGlobalKey);

    const newEncryptedApplicationName = await Cryptography.encryptData(newGlobalKey, ApplicationName);

    if (model.oldGlobalKey) {

      const oldGlobalKey = await Cryptography.getWebCryptoKey(model.oldGlobalKey!);

      protocols =  await Finder.fetchEntities({
        queryName: ProtocolEntity,
        filterOptions: [
          { token: ProtocolEntity.token(a => a.type), value: ProtocolType.value("InternalNotes") },
        ]
      });

      await Promise.all(protocols.map(async p => {
        p.text = await encryptData(newGlobalKey, await decryptData(oldGlobalKey!, p.text, "old GlobalKey"));
        p.modified = true;
      }));
    }

    await API.setEncryptedApplicationName({
      oldEncryptedApplicationName: encryptedAppName,
      newEncryptedApplicationName: newEncryptedApplicationName,
      protocols: protocols
    });

    cleanGlobalKey();
  }

  export function cleanGlobalKey(): void {
    globalKey = null;
    window.localStorage.removeItem(`globalKey`);
    promiseGlobalKey = undefined;
  }

  export namespace API {
    export function getEncryptedApplicationName(): Promise<string | null> {
      return ajaxGet({ url: "/api/getEncryptedApplicationName" });
    }

    export function setEncryptedApplicationName(request: ChangeKeyRequest): Promise<void> {
      return ajaxPost({ url: "/api/setEncryptedApplicationName" }, request);
    }
  }

  interface ChangeKeyRequest {
    oldEncryptedApplicationName: string | null;
    newEncryptedApplicationName: string;
    protocols: Array<ProtocolEntity>;
  }

  interface UserChange {
    user: Lite<UserEntity>;
    oldEncryptedUserKey: string;
    newEncryptedUserKey: string;
  }
}
