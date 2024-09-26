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
import { CareerPathLevelEntity, ChangeGlobalKeyModel, SalaryLevelEntity, UserCareerMessage, UserCareerMixin, UserCareerOperation, UserCareerPermission } from '../Meros.Career';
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

  let promiseUserKey: Promise<void> | undefined;
  export function useUserKey(): CryptoKey | null {
    const forceUpdate = useForceUpdate();
    useDocumentEvent("userKey", forceUpdate, []);
    React.useEffect(() => { promiseUserKey ??= tryAutoUserKey(); }, []);
    return userKeyCached;
  }

  export function useCurrentSalaryLevel(): SalaryLevelEntity | null | "locked" | undefined {

    const userKey = useUserKey();

    const cu = AuthClient.currentUser();

    return useAPI(async () => {

      if (cu == null)
        return null;

      const ep = getMixin(cu, UserCareerMixin).encryptedSalaryLevel;
      if (ep == null)
        return null;

      if (userKey == null)
        return "locked";

      var id = await decryptData(userKey, ep, "userKey");

      return await Navigator.API.fetchEntity(SalaryLevelEntity, id);

    }, [userKey, cu]);
  }

  export function useUserKeyForUser(user: UserEntity | null | undefined):  CryptoKey | undefined | null {

    const userKey = Cryptography.useUserKey();
    const globalKey = Cryptography.useGlobalKey(false);
    const userKeyfromGlobal = useUserKeyFromGlobalKey(user, globalKey);

    if (!isPermissionAuthorized(UserCareerPermission.ShowGlobalKey)) {
      return is(AuthClient.currentUser(), user) ? userKey : null;
    } else {
      return userKeyfromGlobal?.userWebCryptoKey;
    }
  }

  export function useUserKeyFromGlobalKey(user: UserEntity | null | undefined, globalKey: CryptoKey | null | undefined | "not-allowed"): { userKey: string, userWebCryptoKey: CryptoKey } | undefined | null {

      const decryptedUserKeyObj = useAPI(async (signal) => {
        if (globalKey == null || globalKey == "not-allowed" || user == null)
          return null;

        var mixin = getMixin(user, UserCareerMixin);
        if (!mixin.encryptedUserKey)
          return null;

        var userKey = await Cryptography.decryptData(globalKey, mixin.encryptedUserKey, "globalKey");

        return await { userKey, userWebCryptoKey: await Cryptography.getWebCryptoKey(userKey) };
      }, [globalKey, user]);

    return decryptedUserKeyObj;

    }

  export function useUserSalaryLevel(user: UserEntity | null | undefined): SalaryLevelEntity | null | "locked" | undefined {

    var userKey = useUserKeyForUser(user);

    return useAPI(async () => {
      if (userKey == null)
        return 'locked';

      if (user === undefined)
        return undefined;
      if (user === null)
        return null;
      
      var mixin = getMixin(user, UserCareerMixin);
      if (mixin.encryptedSalaryLevel == null)
        return null;
      var id = await decryptData(userKey, mixin.encryptedSalaryLevel , "userKey");
      return await Navigator.API.fetchEntity(SalaryLevelEntity, id);
    }, [userKey, user]);
  }

  async function tryAutoUserKey(): Promise<void> {
    try {

      let password = window.localStorage.getItem(`userKey`);
      if (password != null && userKeyCached == null) {

        const encryptedApplicationName = getMixin(AuthClient.currentUser(), UserCareerMixin).encryptedApplicationName;

        if (encryptedApplicationName == null)
          throw new Error("Encrypted Position is not set");

        var key = await getWebCryptoKey(password);
        var data = await decryptData(key, encryptedApplicationName, "userKey");
        if (data != ApplicationName)
          throw new Error("Invalid Encrypted Position");

        userKeyCached = key;
        document.dispatchEvent(new CustomEvent("userKey"));
      }
    } catch (e) {
      console.error(e);
      window.localStorage.removeItem(`userKey`);
      document.dispatchEvent(new CustomEvent("userKey"));
    }
  }


  export let userKeyCached: CryptoKey | null = null;

  export async function askUserKey(): Promise<undefined> {

    if (userKeyCached)
      return;

    let password = await AutoLineModal.show({
      label: UserCareerMessage.UserKey.niceToString(),
      title: <span>
        <span className="fa-layers fa-fw icon">
          <FontAwesomeIcon icon={["fas", "user"]} color="gray" />
          <FontAwesomeIcon icon={["fas", "key"]} transform="shrink-3 down-5 right-8" color="gold" />
        </span> {UserCareerMessage.UserKey.niceToString()}
      </span>,
      message: UserCareerMessage.PleaseIntroduceYourUserKey.niceToString(),
      type: { name: "string" },
      modalSize: "xs",
    });

    if (password == null)
      return;

    var key = await getWebCryptoKey(password);
    var data = await decryptData(key, getMixin(AuthClient.currentUser(), UserCareerMixin).encryptedApplicationName!, "userKey");
    if (data != ApplicationName)
      throw new Error("Invalid Encrypted position");

    window.localStorage.setItem(`userKey`, password);
    userKeyCached = key;
    document.dispatchEvent(new CustomEvent("userKey"));
  }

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

    var table = await Finder.getResultTableTyped({
      queryName: UserEntity,
      filterOptions: [
        { token: UserEntity.token(a => a.entity).mixin(UserCareerMixin).append(a => a.encryptedUserKey), operation: "DistinctTo" },
      ]
    }, {
      user: UserEntity.token(a => a.entity),
      oldEncryptedUserKey: UserEntity.token(a => a.entity).mixin(UserCareerMixin).append(a => a.encryptedUserKey)
    });

    let userChanges: UserChange[] = [];
    let protocols: ProtocolEntity[] = [];

    const newGlobalKey = await Cryptography.getWebCryptoKey(model.newGlobalKey);

    const newEncryptedApplicationName = await Cryptography.encryptData(newGlobalKey, ApplicationName);

    if (model.oldGlobalKey) {

      const oldGlobalKey = await Cryptography.getWebCryptoKey(model.oldGlobalKey!);

      userChanges = await Promise.all(table.map(async a => {
        const userKey = await decryptData(oldGlobalKey, a.oldEncryptedUserKey!, "old GlobalKey");

        const newEncryptedUserKey = await encryptData(newGlobalKey, userKey);

        return {
          user: a.user,
          oldEncryptedUserKey: a.oldEncryptedUserKey!,
          newEncryptedUserKey: newEncryptedUserKey
        } satisfies UserChange;
      }));

      const protocols =  await Finder.fetchEntities({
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
      userChanges: userChanges,
      protocols: protocols
    });

    cleanGlobalKey();
  }

  export function cleanGlobalKey(): void {
    globalKey = null;
    window.localStorage.removeItem(`globalKey`);
    promiseGlobalKey = undefined;
  }

  export function cleanUserKey(): void {
    userKeyCached = null;
    window.localStorage.removeItem(`userKey`);
    promiseUserKey = undefined;
  }

  export async function changeUserKey(user: UserEntity): Promise<EntityPack<UserEntity>> {

    GraphExplorer.propagateAll(user);

    if (user.modified)
      throw new Error(NormalControlMessage.SaveChangesFirst.niceToString());

    const mixin = getMixin(user, UserCareerMixin);
    var encryptedUserKey = mixin.encryptedUserKey;

    var oldKey = encryptedUserKey ? await getWebCryptoKey(await decryptData(globalKey!, encryptedUserKey, "globalKey")) : null;

    var newUserKey = window.crypto.randomUUID();

    var newKey = await getWebCryptoKey(newUserKey);

    mixin.encryptedApplicationName = await encryptData(newKey, ApplicationName);
    mixin.encryptedUserKey = await encryptData(globalKey!, newUserKey);

    if (oldKey && mixin.encryptedSalaryLevel) {
      mixin.encryptedSalaryLevel = await encryptData(newKey, await decryptData(oldKey, mixin.encryptedSalaryLevel!, "oldUserKey"));
    }
    mixin.modified = true;


    const protocols = oldKey == null ? [] : await Finder.fetchEntities({
      queryName: ProtocolEntity,
      filterOptions: [
        { token: ProtocolEntity.token(a => a.user), value: user },
        { token: ProtocolEntity.token(a => a.type), value: ProtocolType.value("Feedback") },
      ]
    });

    await Promise.all(protocols.map(async p => {
      p.text = await encryptData(newKey, await decryptData(oldKey!, p.text, "oldUserKey"));
      p.modified = true;
    }));

    return Operations.API.executeEntity(user, UserCareerOperation.ChangeKey, protocols);
  }

  export async function sendUserKey(user: UserEntity, userKey: string): Promise<void> {
    await MessageModal.show({
      title:  UserCareerMessage.UserKey.niceToString(),
      message: <div>
        <p>
          {UserCareerMessage.ThisIsTheCurrentUserKeyFor0.niceToString().formatHtml(<strong>{getToString(user)}</strong>)}
        </p>
        <p>
          <code>{userKey}</code>
        </p>
        <p>
          <a href={`mailto:${user.email}?subject=${encodeURIComponent("ReNew AVS user key")}&body=${encodeURIComponent("This is your private user key: " + userKey + "\n\n" + "Plese visit " + location.origin + toAbsoluteUrl("~/") + " to use it. \n\nKind Regards " + getToString(AuthClient.currentUser()))}`} className="btn btn-sm btn-info">
            <FontAwesomeIcon icon="paper-plane" /> {UserCareerMessage.SendEmail.niceToString()}
          </a>
        </p>
      </div>,
      buttons: "ok",
    });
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
    userChanges: Array<UserChange>;
    protocols: Array<ProtocolEntity>;
  }

  interface UserChange {
    user: Lite<UserEntity>;
    oldEncryptedUserKey: string;
    newEncryptedUserKey: string;
  }
}
