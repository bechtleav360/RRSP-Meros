import * as React from 'react'
import { AutoLine, TypeContext, EntityTabRepeater, EntityStrip } from '@framework/Lines'
import { useForceUpdate } from '@framework/Hooks';
import { ContractDocumentEntity, ContractEntity, ContractMessage, ContractProductEntity } from '../Meros.Contract';
import './Contract.css';
import ContractProduct from './ContractProduct';
import { Tabs, Tab } from 'react-bootstrap';
import { SearchControl } from '../../../Framework/Signum/React/Search';
import { DateTime } from 'luxon';

export default function Contract(p: { ctx: TypeContext<ContractEntity> }) {
  const ctx = p.ctx.subCtx({ labelColumns: 3 });
  const forceUpdate = useForceUpdate();

  
  var [terminationText, setTerminationText] = React.useState("");
  var [interval, setInterval] = React.useState(false);
  var [sameStartDate, setSameStartDate] = React.useState(false);
  React.useEffect(() => {
    setSameStartDate(ctx.value.purchaseDateEqualsStartDate);
    if (ctx.value.terminationPeriod) {
      var datetime = DateTime.fromISO(DateTime.now().plus({ months: ctx.value.terminationPeriod }).toString()).toFormat("dd.MM.yyyy");
      setTerminationText(ContractMessage.TheContractMustBeTerminatedBy0AtTheLatest.niceToString(datetime));
    }
    if (ctx.value.contractType == "Subscription" || ctx.value.contractType == "VolumeLicensing") {
      setInterval(true);
    }
    else {
      setInterval(false);
    }
  });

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
              <AutoLine ctx={ctx.subCtx(a => a.purchaseDateEqualsStartDate)} onChange={forceUpdate} />
            </div>
            <div className="col-sm-6">
              <AutoLine ctx={ctx.subCtx(a => a.contractPartner)} mandatory />
              {!sameStartDate && <AutoLine ctx={ctx.subCtx(a => a.startDate)} mandatory />}
            </div>
          </div>
          <div className="row">
            <div className="col-sm-6">
              <AutoLine ctx={ctx.subCtx(a => a.contractType)} mandatory onChange={forceUpdate} />
              {interval && <AutoLine ctx={ctx.subCtx(a => a.renewType)} mandatory /> }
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
              {interval && <AutoLine ctx={ctx.subCtx(a => a.paymentInterval)} mandatory />}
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
          </div>
        </div>
      </Tab>
      {!ctx.value.isNew && <Tab eventKey="documents" title={ContractMessage.Documents.niceToString()}>
        <SearchControl
          findOptions={{
            queryName: ContractDocumentEntity,
            filterOptions: [
              { token: ContractDocumentEntity.token(a => a.entity.contract), value: ctx.value },
            ],
          }}
        />
      </Tab>}
    </Tabs>
  );
}
