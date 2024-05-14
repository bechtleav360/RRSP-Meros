import * as React from 'react'
import { AutoLine, TypeContext } from '@framework/Lines'
import { ContractProductEntity } from '../Meros.Contract';
import { Tabs, Tab } from 'react-bootstrap';

export default function ContractProduct(p: { ctx: TypeContext<ContractProductEntity>, onChangeValues: () => void }) {
  const ctx = p.ctx.subCtx({ labelColumns: 3 });
  const ctxBasic = ctx.subCtx({ formGroupStyle: "Basic" });

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctxBasic.subCtx(a => a.productName)} onChange={p.onChangeValues} />
          <AutoLine ctx={ctxBasic.subCtx(a => a.productType)} onChange={p.onChangeValues} />
          <AutoLine ctx={ctxBasic.subCtx(a => a.productVersion)} onChange={p.onChangeValues} />
          <AutoLine ctx={ctxBasic.subCtx(a => a.quantityOfProducts)} onChange={p.onChangeValues} />
          <AutoLine ctx={ctxBasic.subCtx(a => a.totalAmount)} />
        </div>
        <div className="col-sm-6">
        </div>
      </div>


      <Tabs unmountOnExit mountOnEnter>
        <Tab eventKey="place" title="Physikalischer Ort">
          <fieldset>
            <legend>Invoice Settings</legend>
            <div className="row">
              <div className="col-sm-9">
              </div>
            </div>
          </fieldset>
        </Tab>
        <Tab eventKey="user" title="Benutzer">
          <fieldset>
            <legend>Invoice Settings</legend>
            <div className="row">
              <div className="col-sm-9">
              </div>
            </div>
          </fieldset>
        </Tab>
      </Tabs>
    </div>
  );
}
