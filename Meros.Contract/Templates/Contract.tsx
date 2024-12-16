import * as React from 'react'
import { AutoLine, TypeContext, EntityTabRepeater, EntityStrip } from '@framework/Lines'
import { useForceUpdate } from '@framework/Hooks';
import { ContractDocumentEntity, ContractEntity, ContractMessage, ContractProductEntity } from '../Meros.Contract';
import './Contract.css';
import ContractProduct from './ContractProduct';
import { Tabs, Tab } from 'react-bootstrap';
import { SearchControl } from '../../../Framework/Signum/React/Search';
import { DateTime } from 'luxon';
import { AuthClient } from '../../../Framework/Extensions/Signum.Authorization/AuthClient';
import { AuthAdminClient } from '../../../Framework/Extensions/Signum.Authorization/AuthAdminClient';
import { is, toLite } from '../../../Framework/Signum/React/Signum.Entities';
import { Finder } from '../../../Framework/Signum/React/Finder';
import { Navigator } from '@framework/Navigator'

export default function Contract(p: { ctx: TypeContext<ContractEntity> }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ labelColumns: 3 });
  const forceUpdate = useForceUpdate();

  var newPass = React.useRef<HTMLInputElement>(null);

  function handlePasswordBlur(e: React.SyntheticEvent<any>) {
    p.ctx.value.optionalData.accountPassword = newPass.current ? newPass.current!.value : "";
    forceUpdate();
  }

  function getTerminationText() {
    if (ctx.value.terminationPeriod! >= 0 && ctx.value.runTime && ((ctx.value.orderDate && (ctx.value.purchaseDateEqualsStartDate == true)) || ctx.value.startDate)) {
      var startdate = DateTime.fromISO(ctx.value.purchaseDateEqualsStartDate ? ctx.value.orderDate : ctx.value.startDate!.valueOf());
      var datetime = DateTime.fromISO(startdate.plus({ months: ctx.value.runTime }).minus({ months: ctx.value.terminationPeriod! }).toString()).toFormat("dd.MM.yyyy");
      return ContractMessage.TheContractMustBeTerminatedBy0AtTheLatest.niceToString(datetime);
    }
    return "";
  }

  var [interval, setInterval] = React.useState(false);
  var [currency, setCurrency] = React.useState("€");
  var [readOnly, setReadOnly] = React.useState(ctx.subCtx(a => a.contractname).isMemberReadOnly());
  var [hidden, setHidden] = React.useState(ctx.subCtx(a => a.optionalData).isMemberHidden());

  React.useEffect(() => {
    ctx.value.notificationOnStatusChange = true;
    updateIssuer();
  }, []);

  React.useEffect(() => {
    setInterval(ctx.value.contractType == "Subscription" || ctx.value.contractType == "VolumeLicensing");
  }, [ctx.value.contractType]);

  function updateIssuer() {
    if (ctx.value.issuer != null) {
      Navigator.API.fetch(ctx.value.issuer)
        .then(a => {
          setCurrency(a.currency == "EUR" ? "€" : "$");
      });
    }
  };

  return (
    <Tabs unmountOnExit mountOnEnter>
      <Tab eventKey="data" title={ContractMessage.Data.niceToString()}>
        <div className="ContractModule">
          <div className="row">
            <div className="col-sm-6">
              <AutoLine ctx={ctx.subCtx(a => a.contractname)} mandatory readOnly={readOnly} />
            </div>
            <div className="col-sm-6"></div>
          </div>
          <div className="row">
            <div className="col-sm-6">
              <AutoLine ctx={ctx.subCtx(a => a.issuer)} mandatory onChange={updateIssuer} readOnly={readOnly} />
              <AutoLine ctx={ctx.subCtx(a => a.orderDate)} mandatory readOnly={readOnly} />
              <AutoLine ctx={ctx.subCtx(a => a.purchaseDateEqualsStartDate)} onChange={forceUpdate} readOnly={readOnly} />
            </div>
            <div className="col-sm-6">
              <AutoLine ctx={ctx.subCtx(a => a.contractPartner)} mandatory readOnly={readOnly} />
              {!ctx.value.purchaseDateEqualsStartDate && <AutoLine ctx={ctx.subCtx(a => a.startDate)} mandatory onChange={forceUpdate} readOnly={readOnly} />}
            </div>
          </div>
          <div className="row">
            <div className="col-sm-6">
              <AutoLine ctx={ctx.subCtx(a => a.contractType)} mandatory onChange={forceUpdate} readOnly={readOnly} />
              {interval && <AutoLine ctx={ctx.subCtx(a => a.renewType)} mandatory readOnly={readOnly} />}
              {interval && <AutoLine ctx={ctx.subCtx(a => a.runTime)} mandatory readOnly={readOnly} />}
              {interval && <AutoLine ctx={ctx.subCtx(a => a.paymentMethod)} readOnly={readOnly} />}
              {interval && <AutoLine ctx={ctx.subCtx(a => a.alternativePaymentMethod)} readOnly={readOnly} />}
              {interval && <AutoLine ctx={ctx.subCtx(a => a.terminationPeriod)} mandatory onChange={forceUpdate} readOnly={readOnly} />}
              {(interval && ctx.value.terminationPeriod != null) && <span style={{ color: "orange", fontSize: "80%" }}>{getTerminationText()}</span>}
              <EntityStrip ctx={ctx.subCtx(a => a.personInCharge)} mandatory vertical readOnly={readOnly} />
              <EntityStrip ctx={ctx.subCtx(a => a.projects)} mandatory vertical readOnly={readOnly} />
              <AutoLine ctx={ctx.subCtx(a => a.sum)} mandatory format="currency" unit={currency} readOnly={readOnly} />
              <AutoLine ctx={ctx.subCtx(a => a.invoiceURL)} readOnly={readOnly} />
              <AutoLine ctx={ctx.subCtx(a => a.notificationOnStatusChange)} readOnly={readOnly} />
              <AutoLine ctx={ctx.subCtx(a => a.notificationViaEmail)} readOnly={readOnly} />
            </div>
            <div className="col-sm-6">
              {interval && <AutoLine ctx={ctx.subCtx(a => a.paymentInterval)} mandatory onChange={forceUpdate} readOnly={readOnly} />}
            </div>
          </div>
        </div>
        {!hidden &&
          <EntityTabRepeater
            ctx={ctx.subCtx(a => a.products)}
            getTitle={(pctx: TypeContext<ContractProductEntity>) => pctx.value.isNew ? <></> : <span>{pctx.value.productName} <strong>({pctx.value.quantityOfProducts})</strong></span>}
            onChange={() => forceUpdate()}
          getComponent={pctx => <ContractProduct ctx={pctx} currency={currency} onChangeValues={forceUpdate} />}
          />
        }
      </Tab>
      {!hidden &&
        <Tab eventKey="optionalData" title={ContractMessage.OptionalData.niceToString()}>
          <div className="row">
            <div className="col-sm-6">
              <AutoLine ctx={ctx.subCtx(a => a.optionalData.accountAdmin)} />
              <AutoLine ctx={ctx.subCtx(a => a.optionalData.useCase)} />
              <AutoLine ctx={ctx.subCtx(a => a.optionalData.requirement)} />
              <AutoLine ctx={ctx.subCtx(a => a.optionalData.justification)} />
              <AutoLine ctx={ctx.subCtx(a => a.optionalData.link)} />
              <AutoLine ctx={ctx.subCtx(a => a.optionalData.description)} />
              <AutoLine ctx={ctx.subCtx(a => a.optionalData.comment)} />
              <AutoLine ctx={ctx.subCtx(a => a.optionalData.informationOnOrderingProcess)} />
              <AutoLine ctx={ctx.subCtx(a => a.optionalData.cancellationProcessDescription)} />
            </div>
            <div className="col-sm-6">
              <AutoLine ctx={ctx.subCtx(a => a.optionalData.accountPassword)} />
              {/*<FormGroup ctx={p.ctx} label={ContractEntity.nicePropertyName(a => a.optionalData.accountPassword)}>*/}
              {/*  {inputId => <>*/}
              {/*    <input id={inputId} type="password" ref={newPass} autoComplete="off" className={classes(p.ctx.formControlClass)} onBlur={handlePasswordBlur} />*/}
              {/*    <span><FontAwesomeIcon icon="eye" /></span>*/}
              {/*  </>}*/}
              {/*</FormGroup>*/}
            </div>
          </div>
        </Tab>
      }
      {!hidden &&
        <Tab eventKey="documents" title={ContractMessage.Documents.niceToString()}>
          {ctx.value.isNew && <div className="row"><div className="col-sm-6"><div className="callout-contract">{ContractMessage.PleaseSaveFirstBeforeAccessing0.niceToString(ContractMessage.Documents.niceToString())}</div></div></div>}
          {!ctx.value.isNew &&
            <SearchControl
              findOptions={{
                queryName: ContractDocumentEntity,
                filterOptions: [
                  { token: ContractDocumentEntity.token(a => a.entity.contract), value: ctx.value },
                ],
              }}
            />
          }
        </Tab>
        }
    </Tabs>
  );
}
