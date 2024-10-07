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
import { isPermissionAuthorized } from '@framework/AppContext';
import { useAPI, useForceUpdate } from '@framework/Hooks';
import { IBinding, newLite } from '@framework/Reflection';
import ErrorModal from '@framework/Modals/ErrorModal';

export function EncryptedSalaryRangeLine(p: { ctx: TypeContext<UserEntity>; }): JSX.Element {

  const globalKey = Cryptography.useGlobalKey(false); 
  const finalUserKey = Cryptography.useUserKeyForUser(p.ctx.value);
  const globalKeyPermission = isPermissionAuthorized(UserCareerPermission.ShowGlobalKey);
  const mixin = getMixin(p.ctx.value, UserCareerMixin);
  const isCurrentUser = is(AuthClient.currentUser(), p.ctx.value)

  return (finalUserKey ?
    <EncryptedEntityCombo ctx={p.ctx.subCtx(UserCareerMixin).subCtx(a => a.encryptedSalaryRange, { formGroupStyle: "Basic", readOnly: !globalKeyPermission ? true : undefined })} userKey={finalUserKey} careerPath={mixin.careerPath} />
        :
  <FormGroup ctx={p.ctx.subCtx(UserCareerMixin).subCtx(a => a.encryptedSalaryRange, { formGroupStyle: "Basic" })} >
    {id => <div className={p.ctx.inputGroupClass}>

      <FormControlReadonly ctx={p.ctx} id={id}>
        {Boolean(mixin.encryptedSalaryRange) ? "••••" : undefined}
      </FormControlReadonly>
      <a href="#"
          className={classes("sf-line-button", "sf-view", "btn input-group-text", !globalKeyPermission && !(isCurrentUser && mixin.encryptedSalaryRange) && "disabled")}
        onClick={e => {
          e.preventDefault();
          if (globalKeyPermission)
            Cryptography.askGlobalKey();

          else if (isCurrentUser && mixin.encryptedUserKey)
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
    if (!p.ctx.value)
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
