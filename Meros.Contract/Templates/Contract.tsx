import * as React from 'react'
import { AutoLine, TypeContext, EntityTabRepeater, EntityStrip, FormGroup } from '@framework/Lines'
import { useForceUpdate } from '@framework/Hooks';
import { ContractDocumentEntity, ContractEntity, ContractMessage, ContractProductEntity } from '../Meros.Contract';
import './Contract.css';
import ContractProduct from './ContractProduct';
import { Tabs, Tab } from 'react-bootstrap';
import { SearchControl } from '../../../Framework/Signum/React/Search';
import { DateTime } from 'luxon';
import { classes } from '../../../Framework/Signum/React/Globals';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'

export default function Contract(p: { ctx: TypeContext<ContractEntity> }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ labelColumns: 3 });
  const forceUpdate = useForceUpdate();

  var newPass = React.useRef<HTMLInputElement>(null);

  function handlePasswordBlur(e: React.SyntheticEvent<any>) {
    p.ctx.value.optionalData.accountPassword = newPass.current ? newPass.current!.value : "";
    forceUpdate();
  }

  var [terminationText, setTerminationText] = React.useState("");
  var [interval, setInterval] = React.useState(false);
  var [sameStartDate, setSameStartDate] = React.useState(false);
  React.useEffect(() => {
    setSameStartDate(ctx.value.purchaseDateEqualsStartDate);
    if (ctx.value.terminationPeriod && ctx.value.runTime && ((ctx.value.orderDate && (ctx.value.purchaseDateEqualsStartDate == true)) || ctx.value.startDate)) {
      var startdate = DateTime.fromISO(sameStartDate ? ctx.value.orderDate : ctx.value.startDate!.valueOf());
      var datetime = DateTime.fromISO(startdate.plus({ months: ctx.value.runTime }).minus({ months: ctx.value.terminationPeriod }).toString()).toFormat("dd.MM.yyyy");
      setTerminationText(ContractMessage.TheContractMustBeTerminatedBy0AtTheLatest.niceToString(datetime));
    }
    else {
      setTerminationText("");
    }
    if (ctx.value.contractType == "Subscription" || ctx.value.contractType == "VolumeLicensing") {
      setInterval(true);
    }
    else {
      setInterval(false);
    }
  });

  function updateTerminationText() {
    if (ctx.value.terminationPeriod && ctx.value.runTime && ((ctx.value.orderDate && (ctx.value.purchaseDateEqualsStartDate == true)) || ctx.value.startDate)) {
      var startdate = DateTime.fromISO(sameStartDate ? ctx.value.orderDate : ctx.value.startDate!.valueOf());
      var datetime = DateTime.fromISO(startdate.plus({ months: ctx.value.runTime }).minus({ months: ctx.value.terminationPeriod }).toString()).toFormat("dd.MM.yyyy");
      setTerminationText(ContractMessage.TheContractMustBeTerminatedBy0AtTheLatest.niceToString(datetime));
    }
    forceUpdate();
  }

  return (
    <Tabs unmountOnExit mountOnEnter>
      <Tab eventKey="data" title={ContractMessage.Data.niceToString()}>
        <div className="ContractModule">
          <div className="row">
            <div className="col-sm-6">
              <AutoLine ctx={ctx.subCtx(a => a.contractname)} mandatory />
            </div>
            <div className="col-sm-6"></div>
          </div>
          <div className="row">
            <div className="col-sm-6">
              <AutoLine ctx={ctx.subCtx(a => a.issuer)} mandatory />
              <AutoLine ctx={ctx.subCtx(a => a.orderDate)} mandatory />
              <AutoLine ctx={ctx.subCtx(a => a.purchaseDateEqualsStartDate)} onChange={updateTerminationText} />
            </div>
            <div className="col-sm-6">
              <AutoLine ctx={ctx.subCtx(a => a.contractPartner)} mandatory />
              {!sameStartDate && <AutoLine ctx={ctx.subCtx(a => a.startDate)} mandatory onChange={updateTerminationText} />}
            </div>
          </div>
          <div className="row">
            <div className="col-sm-6">
              <AutoLine ctx={ctx.subCtx(a => a.contractType)} mandatory onChange={forceUpdate} />
              {interval && <AutoLine ctx={ctx.subCtx(a => a.renewType)} mandatory /> }
              {interval && <AutoLine ctx={ctx.subCtx(a => a.runTime)} mandatory /> }
              {interval && <AutoLine ctx={ctx.subCtx(a => a.paymentMethod)} mandatory />}
              {interval && <AutoLine ctx={ctx.subCtx(a => a.terminationPeriod)} mandatory onChange={forceUpdate} />}
              {(interval && ctx.value.terminationPeriod) && <span style={{ color: "orange", fontSize: "80%" }}>{terminationText}</span> }
              <EntityStrip ctx={ctx.subCtx(a => a.personInCharge)} mandatory vertical/>
              <EntityStrip ctx={ctx.subCtx(a => a.projects)} mandatory vertical />
              <AutoLine ctx={ctx.subCtx(a => a.sum)} mandatory />
              <AutoLine ctx={ctx.subCtx(a => a.invoiceURL)} />
              <AutoLine ctx={ctx.subCtx(a => a.notificationOnStatusChange)} />
            </div>
            <div className="col-sm-6">
              {interval && <AutoLine ctx={ctx.subCtx(a => a.paymentInterval)} mandatory onChange={updateTerminationText} />}
            </div>
          </div>
        </div>

        <EntityTabRepeater
          ctx={ctx.subCtx(a => a.products)}
          getTitle={(pctx: TypeContext<ContractProductEntity>) => pctx.value.isNew ? <></> : <span>{pctx.value.productName} <strong>({pctx.value.quantityOfProducts})</strong></span> }
          onChange={() => forceUpdate()}
          getComponent={pctx => <ContractProduct ctx={pctx} onChangeValues={forceUpdate} />}
        />
      </Tab>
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
    </Tabs>
  );
}
