import * as React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { EntityCombo, FormControlReadonly, FormGroup, TypeContext } from '@framework/Lines';
import { CareerPathEntity, SalaryRangeEntity, UserCareerMessage, UserCareerMixin, UserCareerPermission } from '../Meros.Career';
import { Lite, getMixin, is } from '@framework/Signum.Entities';
import { Navigator } from '@framework/Navigator';
import { classes } from '@framework/Globals';
import { Cryptography } from './Cryptography';
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient';
import { currentUser, isPermissionAuthorized } from '@framework/AppContext';
import { useAPI, useForceUpdate } from '@framework/Hooks';
import { IBinding, newLite } from '@framework/Reflection';
import ErrorModal from '@framework/Modals/ErrorModal';
import { Operations } from '@framework/Operations';


export function EncryptedUserKeyLine(p: { ctx: TypeContext<UserEntity> }): JSX.Element {

  const globalKey = Cryptography.useGlobalKey(false);
  const userKey = Cryptography.useUserKeyFromGlobalKey(p.ctx.value, globalKey);
  const mixin = getMixin(p.ctx.value, UserCareerMixin);
  const globalKeyPermission = isPermissionAuthorized(UserCareerPermission.ShowGlobalKey);
  return (
    <FormGroup ctx={p.ctx.subCtx(UserCareerMixin).subCtx(a => a.encryptedUserKey, { formGroupStyle: "Basic" })} htmlAttributes={{ style: { visibility: !globalKeyPermission ? 'hidden' : undefined } }} >
      {id => <div className={p.ctx.inputGroupClass}>
        <FormControlReadonly ctx={p.ctx} id={id}>
          {Boolean(mixin.encryptedUserKey) ? (userKey?.userKey ?? "••••") : undefined}
        </FormControlReadonly>
        {!p.ctx.readOnly && globalKey &&
          <a href="#" className={classes("sf-line-button", "sf-view", "btn input-group-text")} onClick={async e => {
            e.preventDefault();
            var pack = await Cryptography.changeUserKey(p.ctx.value);
            Operations.notifySuccess();
            p.ctx.frame!.onReload(pack);
          }}>
            <FontAwesomeIcon icon="refresh" title={UserCareerMessage.GenerateNewUserKey.niceToString()} />
          </a>}

        {userKey?.userKey &&
          <a href="#" className={classes("sf-line-button", "sf-view", "btn input-group-text")} onClick={async e => {
            e.preventDefault();
            await Cryptography.sendUserKey(p.ctx.value, userKey?.userKey);
          }}>
            <FontAwesomeIcon icon="send" title={UserCareerMessage.SendEmail.niceToString()} />
          </a>}

        {globalKeyPermission && <a href="#" className={classes("sf-line-button", "sf-view", "btn input-group-text", globalKey && "disabled")} onClick={e => { e.preventDefault(); !globalKey && Cryptography.askGlobalKey(); }}>
          <FontAwesomeIcon icon={globalKey ? "lock-open" : "lock"} />
        </a>
        }
      </div>}
    </FormGroup>
  );
}

export function EncryptedSalaryRangeLine(p: { ctx: TypeContext<UserEntity>; }): JSX.Element {

  const globalKey = Cryptography.useGlobalKey(false); 
  const finalUserKey = Cryptography.useUserKeyForUser(p.ctx.value);
  const globalKeyPermission = isPermissionAuthorized(UserCareerPermission.ShowGlobalKey);
  const mixin = getMixin(p.ctx.value, UserCareerMixin);

  return (finalUserKey ?
    <EncryptedEntityCombo ctx={p.ctx.subCtx(UserCareerMixin).subCtx(a => a.encryptedSalaryRange, { formGroupStyle: "Basic", readOnly: globalKey == null ? true : undefined })} userKey={finalUserKey} careerPath={mixin.careerPath} />
        :
  <FormGroup ctx={p.ctx.subCtx(UserCareerMixin).subCtx(a => a.encryptedSalaryRange, { formGroupStyle: "Basic" })} >
    {id => <div className={p.ctx.inputGroupClass}>

      <FormControlReadonly ctx={p.ctx} id={id}>
        {Boolean(mixin.encryptedSalaryRange) ? "••••" : undefined}
      </FormControlReadonly>
      <a href="#"
        className={classes("sf-line-button", "sf-view", "btn input-group-text", !globalKeyPermission && !(currentUser && mixin.encryptedSalaryRange) && "disabled")}
        onClick={e => {
          e.preventDefault();
          if (globalKeyPermission)
            Cryptography.askGlobalKey();

          else if (currentUser && mixin.encryptedUserKey)
            Cryptography.askUserKey()

          return;
        }}>
        <FontAwesomeIcon icon={finalUserKey ? "lock-open" : "lock"} />
      </a>
    </div>}
  </FormGroup>
  
  );

}





function EncryptedEntityCombo(p: { ctx: TypeContext<string | null>, userKey: CryptoKey, careerPath: Lite<CareerPathEntity> | null }) {
  const forceUpdate = useForceUpdate();
  const salaryRange = useAPI(async signal => {
    if (p.ctx.value == null)
      return null;

    var salaryRangeId = await Cryptography.decryptData(p.userKey, p.ctx.value, "userKey");

    var lite = newLite(SalaryRangeEntity, salaryRangeId);
    try {
      await Navigator.API.fillLiteModels(lite);
    } catch (e) {
      await ErrorModal.showErrorModal(e);
    }
    return lite;
  }, [p.userKey, p.ctx.value]);

  var ctx2 = new TypeContext<Lite<SalaryRangeEntity> | null>(p.ctx, undefined, p.ctx.propertyRoute, new EncryptBinding<Lite<SalaryRangeEntity> | null>(p.ctx.binding,
    salaryRange ?? null,
    async newVal => {
      var encrypted = newVal == null ? null : await Cryptography.encryptData(p.userKey, newVal.id!.toString());
      p.ctx.value = encrypted;
      forceUpdate();
    }));

  return (
    <EntityCombo ctx={ctx2} formGroupStyle="Basic"
      type={{ name: SalaryRangeEntity.typeName, isLite: true }}
      extraButtons={vl => 
        <a href="#"
          className={classes("sf-line-button", "sf-view", "btn input-group-text", "disabled")}>
          <FontAwesomeIcon icon={"lock-open"} />
        </a>
      } />
  );
}

export class EncryptBinding<T> implements IBinding<T> {
  parentBinding: IBinding<T>;
  value: T;
  onSetValue: (val: T) => void;
  constructor(parentBinding: IBinding<any>, value: T, onSetValue: (val: T) => void) {
    this.parentBinding = parentBinding;
    this.suffix = parentBinding.suffix;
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
    return this.parentBinding.getIsReadonly();
  }
  getError(): string | undefined {
    return this.parentBinding.getError();
  }
  setError(value: string | undefined): void {
    return this.parentBinding.setError(value);
  }
}
