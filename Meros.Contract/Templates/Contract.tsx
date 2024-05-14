import * as React from 'react'
import { AutoLine, TypeContext, EntityTabRepeater } from '@framework/Lines'
import { useForceUpdate } from '@framework/Hooks';
import { ContractEntity, ContractProductEntity } from '../Meros.Contract';
import './Contract.css';
import ContractProduct from './ContractProduct';

export default function Contract(p: { ctx: TypeContext<ContractEntity> }) {
  const ctx = p.ctx.subCtx({ labelColumns: 3 });
  const ctxBasic = p.ctx.subCtx({ formGroupStyle: "Basic" });
  const forceUpdate = useForceUpdate();

  //function checkProductQuantity() {
  //  if (ctx.value.licenseType.isForAllUsers)
  //    ctx.value.products.forEach(a => a.element.quantity = 0);
  //  forceUpdate();
  //}

  return (
    <div className="ContractModule">
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(a => a.contractname)} mandatory />
          <AutoLine ctx={ctx.subCtx(a => a.issuer)} mandatory />
          <AutoLine ctx={ctx.subCtx(a => a.orderDate)} mandatory />
          <AutoLine ctx={ctx.subCtx(a => a.startDate)} mandatory />
          <AutoLine ctx={ctx.subCtx(a => a.purchaseDateEqualsStartDate)} mandatory />
          <AutoLine ctx={ctx.subCtx(a => a.contractType)} mandatory />
          <AutoLine ctx={ctx.subCtx(a => a.renewType)} mandatory />
          <AutoLine ctx={ctx.subCtx(a => a.paymentType)} mandatory />
          <AutoLine ctx={ctx.subCtx(a => a.terminationPeriod)} mandatory />
          <AutoLine ctx={ctx.subCtx(a => a.personInCharge)} mandatory />
          <AutoLine ctx={ctx.subCtx(a => a.projects)} mandatory />
          <AutoLine ctx={ctx.subCtx(a => a.sum)} mandatory />
          <AutoLine ctx={ctx.subCtx(a => a.invoiceURL)} mandatory />
          <AutoLine ctx={ctx.subCtx(a => a.notificationOnStatusChange)} mandatory />
          <AutoLine ctx={ctx.subCtx(a => a.status)} mandatory />
          <AutoLine ctx={ctx.subCtx(a => a.products)} mandatory />
        </div>
        <div className="col-sm-6">
          <></>
          <AutoLine ctx={ctx.subCtx(a => a.contractPartner)} mandatory />
          <></>
          <></>
          <></>
          <AutoLine ctx={ctx.subCtx(a => a.paymentInterval)} mandatory />
        </div>
      </div>


      {/*<fieldset>*/}
      {/*  <legend>Optional Data</legend>*/}
      {/*  <div className="row">*/}
      {/*    <div className="col-sm-6">*/}
      {/*      <AutoLine ctx={ctx.subCtx(a => a.optionalData.accountUser)} onChange={() => { forceUpdate(); }} />*/}
      {/*      <EntityLine ctx={ctx.subCtx(a => a.optionalData.useCase)} />*/}
      {/*      <AutoLine ctx={ctx.subCtx(a => a.optionalData.justification)} />*/}
      {/*      <AutoLine ctx={ctx.subCtx(a => a.optionalData.description)} />*/}
      {/*    </div>*/}
      {/*    <div className="col-sm-6">*/}
      {/*      {ctx.value.optionalData.accountUser != "" && <AutoLine ctx={ctx.subCtx(a => a.optionalData.accountPassword)} />}*/}
      {/*      <AutoLine ctx={ctx.subCtx(a => a.optionalData.link)} />*/}
      {/*      <AutoLine ctx={ctx.subCtx(a => a.optionalData.requirement)} />*/}
      {/*      <AutoLine ctx={ctx.subCtx(a => a.optionalData.comment)} />*/}
      {/*    </div>*/}
      {/*  </div>*/}
      {/*</fieldset>*/}
      {/*<br />*/}


      <EntityTabRepeater
        ctx={ctx.subCtx(a => a.products)}
        getTitle={(pctx: TypeContext<ContractProductEntity>) => <span>{pctx.value.productName} <strong>({pctx.value.quantityOfProducts})</strong></span>}
        onChange={() => forceUpdate()}
        getComponent={pctx => <ContractProduct ctx={pctx} onChangeValues={forceUpdate} />}
      />
    </div>
  );
}
