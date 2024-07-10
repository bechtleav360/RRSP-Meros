import * as React from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { EntityCombo, FormControlReadonly, FormGroup, TypeContext } from '@framework/Lines';
import { CareerPathEntity, PositionEntity, PracticeEntity, UserCareerMessage, UserCareerMixin, UserCareerPermission } from '../Meros.Career';
import { Lite, getMixin, is } from '@framework/Signum.Entities';
import { Navigator } from '@framework/Navigator';
import { classes } from '@framework/Globals';
import { Cryptography } from './Cryptography';
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient';
import { currentUser, isPermissionAuthorized } from '@framework/AppContext';
import { useAPI, useForceUpdate } from '@framework/Hooks';
import { IBinding, newLite } from '@framework/Reflection';
import ErrorModal from '@framework/Modals/ErrorModal';

export function UserSecured(p: { ctx: TypeContext<UserEntity>; }): React.JSX.Element {
  
  const globalKey = Cryptography.useGlobalKey(false);
  const userKey = Cryptography.useUserKey();
  const isCurrentUser = is(AuthClient.currentUser(), p.ctx.value);

  const globalKeyPermission = isPermissionAuthorized(UserCareerPermission.ShowGlobalKey);

  var mixin = getMixin(p.ctx.value, UserCareerMixin);

  const decryptedUserKey = useAPI(async (signal) => {
    if (globalKey == null || globalKey == "not-allowed" || mixin.encryptedUserKey == null)
      return null;

    var userKey = await Cryptography.decryptData(globalKey, mixin.encryptedUserKey, "globalKey");

    return await { userKey, userWebCryptoKey: await Cryptography.getWebCryptoKey(userKey) };
  }, [globalKey, mixin.encryptedUserKey]);

  var finalUserKey = globalKeyPermission ? decryptedUserKey?.userWebCryptoKey :
    isCurrentUser ? userKey : null;


  return (
    <div>

      <FormGroup ctx={p.ctx.subCtx(UserCareerMixin).subCtx(a => a.encryptedUserKey, { formGroupStyle: "Basic" })}
        helpText={!globalKey && globalKeyPermission ?
          UserCareerMessage.Introduce0ToChangeIt.niceToString().formatHtml(<a href="#" onClick={e => { e.preventDefault(); Cryptography.askGlobalKey(); }}>{UserCareerMessage.GlobalKey.niceToString()}</a>) :
          UserCareerMessage.EncryptedWithGlobalKey.niceToString()}>
        {id => <div className={p.ctx.inputGroupClass}>
          <FormControlReadonly ctx={p.ctx} id={id}>
            {Boolean(mixin.encryptedUserKey) ? (decryptedUserKey?.userKey ?? "••••") : undefined}
          </FormControlReadonly>
          {!p.ctx.readOnly && globalKey &&
            <a href="#" className={classes("sf-line-button", "sf-view", "btn input-group-text")} onClick={async e => {
              e.preventDefault();
              await Cryptography.changeUserKey(p.ctx.value);
              p.ctx.frame!.entityComponent!.forceUpdate();
            }}>
              <FontAwesomeIcon icon="refresh" title={UserCareerMessage.GenerateNewUserKey.niceToString()} />
            </a>}

          {isPermissionAuthorized(UserCareerPermission.ShowGlobalKey) && <a href="#" className={classes("sf-line-button", "sf-view", "btn input-group-text", globalKey && "disabled")} onClick={e => { e.preventDefault(); !globalKey && Cryptography.askGlobalKey(); }}>
            <FontAwesomeIcon icon={globalKey ? "lock-open" : "lock"} />
          </a>
          }
        </div>}
      </FormGroup>

      {finalUserKey ?
        <EncryptedEntityCombo ctx={p.ctx.subCtx(UserCareerMixin).subCtx(a => a.encryptedPosition, { formGroupStyle: "Basic", readOnly: globalKey == null })} userKey={finalUserKey} careerPath={mixin.carrerPath} />
        :
        <FormGroup ctx={p.ctx.subCtx(UserCareerMixin).subCtx(a => a.encryptedPosition, { formGroupStyle: "Basic" })}
          helpText={!globalKey && globalKeyPermission ?
            UserCareerMessage.Introduce0ToChangeIt.niceToString().formatHtml(< a href="#" onClick={e => { e.preventDefault(); Cryptography.askGlobalKey(); }}>{UserCareerMessage.GlobalKey.niceToString()}</a>) :
            isCurrentUser && userKey ? UserCareerMessage.Introduce0ToSeeIt.niceToString(<a href="#" onClick={e => { e.preventDefault(); Cryptography.askUserKey(); }}>{UserCareerMessage.UserKey.niceToString()}</a>) :
              UserCareerMessage.EncryptedWithUserKey.niceToString()}>
          {id => <div className={p.ctx.inputGroupClass}>

            <FormControlReadonly ctx={p.ctx} id={id}>
              {Boolean(mixin.encryptedPosition) ? "••••" : undefined}
            </FormControlReadonly>
            <a href="#"
              className={classes("sf-line-button", "sf-view", "btn input-group-text", !globalKeyPermission && !(currentUser && mixin.encryptedPosition) && "disabled")}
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
      }

    </div>
  );
}


function EncryptedEntityCombo(p: { ctx: TypeContext<string | null>, userKey: CryptoKey, careerPath: Lite<CareerPathEntity> | null }) {
  const forceUpdate = useForceUpdate();
  const position = useAPI(async signal => {
    if (p.ctx.value == null)
      return null;

    var positionId = await Cryptography.decryptData(p.userKey, p.ctx.value, "userKey");

    var lite = newLite(PositionEntity, positionId);
    try {
      await Navigator.API.fillLiteModels(lite);
    } catch (e) {
      await ErrorModal.showErrorModal(e);
    }
    return lite;
  }, [p.userKey, p.ctx.value]);

  var ctx2 = new TypeContext<Lite<PositionEntity> | null>(p.ctx, undefined, p.ctx.propertyRoute, new EncryptBinding<Lite<PositionEntity> | null>(p.ctx.binding,
    position ?? null,
    async newVal => {
      var encrypted = newVal == null ? null : await Cryptography.encryptData(p.userKey, newVal.id!.toString());
      p.ctx.value = encrypted;
      forceUpdate();
    }));

  return (
    <EntityCombo ctx={ctx2} formGroupStyle="Basic"
      type={{ name: PositionEntity.typeName, isLite: true }}
      helpText={UserCareerMessage.EncryptedWithUserKey.niceToString()}
      findOptions={{
        queryName: PositionEntity,
        filterOptions: [{
          token: PositionEntity.token(a => a.careerPath),
          value: p.careerPath
        }]
      }} extraButtons={vl => 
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
