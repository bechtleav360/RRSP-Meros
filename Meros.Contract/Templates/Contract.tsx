import * as React from 'react'
import { AutoLine, TypeContext, EntityTabRepeater, EntityStrip } from '@framework/Lines'
import { useAPI, useForceUpdate } from '@framework/Hooks';
import { ContractDocumentEntity, ContractEntity, ContractMessage, ContractProductEntity } from '../Meros.Contract';
import './Contract.css';
import ContractProduct from './ContractProduct';
import { Tabs, Tab } from 'react-bootstrap';
import { SearchControl } from '../../../Framework/Signum/React/Search';
import { DateTime } from 'luxon';
import { AuthClient } from '../../../Framework/Extensions/Signum.Authorization/AuthClient';
import { AuthAdminClient } from '../../../Framework/Extensions/Signum.Authorization/AuthAdminClient';
import { is, Lite, toLite } from '../../../Framework/Signum/React/Signum.Entities';
import { Finder } from '../../../Framework/Signum/React/Finder';
import { Navigator } from '@framework/Navigator'
import { UserEntity } from '../../../Framework/Extensions/Signum.Authorization/Signum.Authorization';
import { ContractClient } from '../ContractClient';

export default function Contract(p: { ctx: TypeContext<ContractEntity> }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ labelColumns: 3 });
  const forceUpdate = useForceUpdate();

  var newPass = React.useRef<HTMLInputElement>(null);

  function handlePasswordBlur(e: React.SyntheticEvent<any>) {
    p.ctx.value.optionalData.accountPassword = newPass.current ? newPass.current!.value : "";
    forceUpdate();
  }

  function getTerminationText() {
    if (ctx.value.status != "Draft" && ctx.value.terminationPeriod! >= 0 && ctx.value.runTime && ((ctx.value.orderDate && (ctx.value.purchaseDateEqualsStartDate == true)) || ctx.value.startDate)) {
      var startDate = DateTime.fromISO((ctx.value.purchaseDateEqualsStartDate ? ctx.value.orderDate : ctx.value.startDate!.valueOf())!);
      var exDate = startDate;
      var checkDate = startDate;
      do {
        exDate = DateTime.fromISO(exDate.plus({ months: ctx.value.runTime }).toString());
        if (ctx.value.terminationPeriodUnit == "Day")
          checkDate = exDate.minus({ days: ctx.value.terminationPeriod! })
        else if (ctx.value.terminationPeriodUnit == "Week")
          checkDate = exDate.minus({ weeks: ctx.value.terminationPeriod! })
        else if (ctx.value.terminationPeriodUnit == "Month")
          checkDate = exDate.minus({ months: ctx.value.terminationPeriod! })
        else if (ctx.value.terminationPeriodUnit == "Year")
          checkDate = exDate.minus({ years: ctx.value.terminationPeriod! })
        else
          return "Not expected TerminationPeriodUnit";

        console.log(DateTime.fromISO(checkDate.toString()).toFormat("dd.MM.yyyy"));
      } while (checkDate < DateTime.now())
      return ContractMessage.TheContractMustBeTerminatedBy0AtTheLatest.niceToString(DateTime.fromISO(checkDate.toString()).toFormat("dd.MM.yyyy"));
    }
    return "";
  }

  var [interval, setInterval] = React.useState(false);
  var [currency, setCurrency] = React.useState("€");
  var [readOnly, setReadOnly] = React.useState(ctx.subCtx(a => a.contractname).isMemberReadOnly());
  var [mandatory, setMandatory] = React.useState(!ctx.value.isNew || !(ctx.value.status == "Draft"));
  var [hidden, setHidden] = React.useState(ctx.subCtx(a => a.optionalData).isMemberHidden());
  var [lastUpdate, setLastUpdate] = React.useState<string | null>(null);
  var [showAlert, setAlert] = React.useState<boolean>(false);

  React.useEffect(() => {
    ctx.value.notificationOnStatusChange = true;
    updateIssuer();
    //ContractClient.API.updateByLastUser(toLite(ctx.value)).then(u => setLastUpdate(u));
    if (ctx.value.isNew || ctx.value.status == "Draft")
      setAlert(true);
  }, []);

  React.useEffect(() => {
    if (ctx.value.isNew || ctx.value.status == "Draft")
      setAlert(true);
    else
      setAlert(false);
  }, [ctx.value.status]);

  React.useEffect(() => {
    setInterval(ctx.value.contractType == "Subscription" || ctx.value.contractType == "VolumeLicensing");
  }, [ctx.value.contractType]);

  React.useEffect(() => {
    getTerminationText();
  }, [ctx.value.terminationPeriod, ctx.value.terminationPeriodUnit, ctx.value.orderDate, ctx.value.purchaseDateEqualsStartDate, ctx.value.startDate, ctx.value.runTime]);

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
        {showAlert && <div className="alert alert-warning" role="alert">
          {ContractMessage.ContractDraftModeMessage.niceToString()}
        </div>}
        <div className="ContractModule">
          {lastUpdate != null && lastUpdate != undefined &&
              <div className="alert alter-info" role="alert">
                {ContractMessage.LastUpdatedBy0.niceToString(lastUpdate)}
            </div>}
          <div className="row">
            <div className="col-sm-6">
              <AutoLine ctx={ctx.subCtx(a => a.contractname)} mandatory={mandatory} readOnly={readOnly} />
            </div>
            <div className="col-sm-6"></div>
          </div>
          <div className="row">
            <div className="col-sm-6">
              <AutoLine ctx={ctx.subCtx(a => a.issuer)} mandatory={mandatory} onChange={updateIssuer} readOnly={readOnly} />
              <AutoLine ctx={ctx.subCtx(a => a.issuerEqualsContractPartner)} onChange={forceUpdate} readOnly={readOnly} />
              <AutoLine ctx={ctx.subCtx(a => a.orderDate)} mandatory={mandatory} readOnly={readOnly} />
              <AutoLine ctx={ctx.subCtx(a => a.purchaseDateEqualsStartDate)} onChange={forceUpdate} readOnly={readOnly} />
            </div>
            <div className="col-sm-6">
              {!ctx.value.issuerEqualsContractPartner && <AutoLine ctx={ctx.subCtx(a => a.contractPartner)} mandatory={mandatory} onChange={forceUpdate} readOnly={readOnly} />}
              {!ctx.value.purchaseDateEqualsStartDate && <AutoLine ctx={ctx.subCtx(a => a.startDate)} mandatory={mandatory} onChange={forceUpdate} readOnly={readOnly} />}
            </div>
          </div>
          <div className="row">
            <div className="col-sm-6">
              <AutoLine ctx={ctx.subCtx(a => a.contractType)} mandatory={mandatory} onChange={forceUpdate} readOnly={readOnly} />
              {interval && <AutoLine ctx={ctx.subCtx(a => a.renewType)} mandatory={mandatory} readOnly={readOnly} />}
              {interval && <AutoLine ctx={ctx.subCtx(a => a.runTime)} mandatory={mandatory} onChange={forceUpdate} readOnly={readOnly} />}
              {interval && <AutoLine ctx={ctx.subCtx(a => a.paymentMethod)} readOnly={readOnly} />}
              {interval && <AutoLine ctx={ctx.subCtx(a => a.alternativePaymentMethod)} readOnly={readOnly} />}
            </div>
            <div className="col-sm-6">
              {interval && <AutoLine ctx={ctx.subCtx(a => a.paymentInterval)} mandatory={mandatory} onChange={forceUpdate} readOnly={readOnly} />}
            </div>
          </div>
          {interval &&
            <div className="row">
                <div className="col-sm-6">
                  <div className="row">
                    <div className="col-sm-10 custom-fordropdown-contract">
                    <AutoLine ctx={ctx.subCtx(a => a.terminationPeriod)} mandatory={mandatory} onChange={forceUpdate} readOnly={readOnly} />
                  </div>
                  <div className="col-sm-2 custom-dropdown-contract">
                    <AutoLine ctx={ctx.subCtx(a => a.terminationPeriodUnit)} onChange={forceUpdate} readOnly={readOnly} label={false} />
                  </div>
                </div>
              </div>
            </div>}
          <div className="row">
            <div className="col-sm-6">
              {(interval && ctx.value.terminationPeriod != null) && <span style={{ color: "orange", fontSize: "80%" }}>{getTerminationText()}</span>}
              <EntityStrip ctx={ctx.subCtx(a => a.personInCharge)} mandatory={mandatory} vertical readOnly={readOnly} />
              <EntityStrip ctx={ctx.subCtx(a => a.projects)} mandatory={mandatory} vertical readOnly={readOnly} />
              <AutoLine ctx={ctx.subCtx(a => a.sum)} mandatory={mandatory} format="currency" unit={currency} readOnly={readOnly} />
              <AutoLine ctx={ctx.subCtx(a => a.invoiceURL)} readOnly={readOnly} />
              <AutoLine ctx={ctx.subCtx(a => a.notificationOnStatusChange)} readOnly={readOnly} />
              <AutoLine ctx={ctx.subCtx(a => a.notificationViaEmail)} readOnly={readOnly} />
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
