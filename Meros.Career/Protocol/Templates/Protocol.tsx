import * as React from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { EntityCombo, TypeContext, AutoLine, CheckboxLine, TextAreaLine, EntityBaseController, EnumLine } from '@framework/Lines'
import { EntityLink, SearchControl } from '@framework/Search';
import { useAPI, useForceUpdate } from '@framework/Hooks';
import { mlistItemContext } from '@framework/TypeContext';
import { getToString, is, newMListElement } from '@framework/Signum.Entities';
import { Navigator } from '@framework/Navigator';
import { Finder } from '@framework/Finder';
import { ProtocolEntity } from '../Meros.Career.Protocol';
import Markdown from 'react-markdown';
import { MultiFileLine } from '@extensions/Signum.Files/Files';
import { Cryptography } from '../../Career/Cryptography';
import { UserCareerPermission } from '../../Meros.Career';
import { isPermissionAuthorized } from '@framework/AppContext';
import { AuthClient } from '@extensions/Signum.Authorization/AuthClient';
import { UserEntity } from '@extensions/Signum.Authorization/Signum.Authorization';
import { classes } from '@framework/Globals';
import { IBinding } from '@framework/Reflection';

export default function Protocol(p: { ctx: TypeContext<ProtocolEntity> }): React.JSX.Element {
  const forceUpdate = useForceUpdate();
  const ctx = p.ctx.subCtx({ labelColumns: 2, formGroupStyle: 'Basic' });

  const globalKey = Cryptography.useGlobalKey(false);
  const user = Navigator.useFetchInState(p.ctx.value.user);
  const userKey = Cryptography.useUserKeyForUser(user);
  const globalKeyPermission = isPermissionAuthorized(UserCareerPermission.ShowGlobalKey);

  const cryptoKeyName = ctx.value.type == "InternalNotes" ? "globalKey" :
    !is(user, AuthClient.currentUser()) ? "userKey from " + getToString(user) :
      "userKey";
  const finalKey = !globalKeyPermission && !is(user, AuthClient.currentUser()) ? "other-user" :
    ctx.value.type == "InternalNotes" ? globalKey : userKey;

  return (
    <div>
      <div className="row">
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(pr => pr.user)} readOnly={Boolean(ctx.value.text)} onChange={forceUpdate} />
        </div>
        <div className="col-sm-4">
          <EnumLine ctx={ctx.subCtx(pr => pr.type)} readOnly={Boolean(ctx.value.text)} onChange={forceUpdate} optionItems={globalKeyPermission ? ["Feedback", "InternalNotes"] : ["Feedback"]} />
        </div>
        <div className="col-sm-4">
          <AutoLine ctx={ctx.subCtx(pr => pr.date)} />
        </div>
      </div>
      <AutoLine ctx={ctx.subCtx(pr => pr.title)} />

      {ctx.value.user && ctx.value.type && <div>

        {finalKey === undefined ? null :
          finalKey == null ? <div className={classes("alert", "alert-warning")}>
            <a href="#"
              className={classes("btn btn-warning")}
              onClick={e => {
                e.preventDefault();
                if (globalKeyPermission)
                  Cryptography.askGlobalKey();

                else if (is(user, AuthClient.currentUser()))
                  Cryptography.askUserKey()

                return;
              }}>
              <FontAwesomeIcon icon={"lock"} /> Encrypted with {cryptoKeyName}
            </a>
          </div> :
            finalKey == "not-allowed" || finalKey == "other-user" ?
              <div className={classes("alert", "alert-danger")}>
                <FontAwesomeIcon icon={"lock"} /> Encrypted with {cryptoKeyName}
              </div>
              :
              <div className={classes("alert", "alert-success")}>
                <span className="fa-layers fa-fw icon">
                  <FontAwesomeIcon icon={["fas", ctx.value.type == "InternalNotes" ? "earth-america" : "user"]} color="gray" />
                  <FontAwesomeIcon icon={["fas", "key"]} transform="shrink-3 down-5 right-8" color="gold" />
                </span> Sucessfully decrypting/encrypting with {cryptoKeyName}
              </div>
        }

        {finalKey instanceof CryptoKey &&
          <DecryptCtx ctx={ctx.subCtx(a => a.text)} cryptoKey={finalKey} cryptoKeyName={cryptoKeyName}>
            {(ctx) =>
              <div className="row">
                {!ctx.readOnly && <div className="col-sm-6">
                  <TextAreaLine ctx={ctx} onChange={forceUpdate} />
                </div>}
                <div className={`col-sm-${ctx.readOnly ? 12 : 6}`}>
                  <label>Preview</label>
                  <div className='form-control form-control-sm' style={{ minHeight: 50 }}><Markdown >{ctx.value}</Markdown></div>

                </div>
              </div>
            }
          </DecryptCtx>
        }

        <MultiFileLine ctx={ctx.subCtx(pr => pr.attachments)} helpText="Warning: Attachments are not encrypted!" />
      </div>
      }

    </div>
  );
}



export function DecryptCtx<T extends string | undefined | null>(p: {
  ctx: TypeContext<T>,
  cryptoKey: CryptoKey,
  cryptoKeyName: string;
  children: (ctx: TypeContext<T>) => React.ReactElement,
  onlySetOnBlur?: boolean
}): React.ReactElement {

  const [decrypted, setDecrypted] = React.useState<string | null | undefined>(undefined);

  React.useEffect(() => {

    if (p.ctx.value == null) {
      setDecrypted(null);
    }
    else {
      Cryptography.decryptData(p.cryptoKey, p.ctx.value, p.cryptoKeyName).then(v => setDecrypted(v));
    }
  }, [p.ctx.value, p.cryptoKey]);

  async function handleOnBlur(newValue?: string | null) {
    if ((newValue || decrypted)) {
      var encrypted = await Cryptography.encryptData(p.cryptoKey, newValue ?? decrypted!);
      p.ctx.binding.setValue(encrypted as T);
    }
  }

  var ctx2 = new TypeContext<T>(p.ctx, undefined, p.ctx.propertyRoute, new EncryptBinding<T>(p.ctx.binding, decrypted as T, async newVal => {
    if (!p.onlySetOnBlur)
      handleOnBlur(newVal);
    setDecrypted(newVal);
  }));

  return p.children(ctx2);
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
