import * as React from 'react'
import { ValueLine, EntityLine, EntityCombo, TypeContext } from '@framework/Lines'
import { LicenseInvoiceEntity } from '../Agile360.License';
import './License.css';

export default function LicenseInvoice(p: { ctx: TypeContext<LicenseInvoiceEntity> }) {
  const ctx = p.ctx.subCtx({ labelColumns: 3 });
  const ctxBasic = ctx.subCtx({ formGroupStyle: "Basic" })
  return (
    <div>
      <div className="row">
        <div className="col-sm-8">
          <EntityLine ctx={ctxBasic.subCtx(a => a.license)} readOnly />
        </div>
        <div className="col-sm-4">
          <ValueLine ctx={ctxBasic.subCtx(a => a.status)} readOnly />
        </div>
      </div>
      <div className="row">
        <div className="col-sm-4">
          <ValueLine ctx={ctxBasic.subCtx(a => a.invoiceDate)} />
        </div>
        <div className="col-sm-4">
          <EntityCombo ctx={ctxBasic.subCtx(a => a.paymentMode)} />
        </div>
        <div className="col-sm-4">
          <ValueLine ctx={ctxBasic.subCtx(a => a.invoicePrice)} />
        </div>
      </div>
    </div>
    );
}
