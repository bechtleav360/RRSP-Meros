import * as React from 'react'
import { ValueLine, EntityLine, EntityStrip, TypeContext, EntityTable } from '@framework/Lines'
import { LicenseMessage, LicenseProductEntity, LicenseTypeEntity, LicensekeyForUserEmbedded } from '../Agile360.License';
import './License.css';

export default function LicenseProduct(p: { ctx: TypeContext<LicenseProductEntity>, licenseType: LicenseTypeEntity, onChangeValues: () => void }) {
  const ctx = p.ctx.subCtx({ labelColumns: 3 });
  const ctxBasic = ctx.subCtx({ formGroupStyle: "Basic" });

  return (
    <div>
      <div className="row">
        <div className="col-sm-4">
          <ValueLine ctx={ctxBasic.subCtx(a => a.name)} onChange={p.onChangeValues} />
        </div>
        <div className="col-sm-4">
            <ValueLine ctx={ctxBasic.subCtx(a => a.quantity)} onChange={p.onChangeValues} readOnly={(p.licenseType.isForAllUsers)? true : false } />
        </div>
        <div className="col-sm-4">
          <EntityStrip ctx={ctxBasic.subCtx(a => a.projects)} />
        </div>
      </div>


      <div className="row">
        <div className="col-sm-12">
          {(!p.licenseType.isForAllUsers && p.ctx.subCtx(x => x.quantity).value > 0) &&
            <EntityTable ctx={ctx.subCtx(w => w.licensekeyForUsers)}
              find={false} create={(p.ctx.subCtx(x => x.quantity).value > ctx.subCtx(w => w.licensekeyForUsers.length).value) ? true : false} avoidFieldSet view={true}
            firstColumnHtmlAttributes={{ style: { width: "50px" } }}
            columns={EntityTable.typedColumns<LicensekeyForUserEmbedded>([
              { property: d => d.user, template: rctx => <EntityLine ctx={rctx.subCtx(a => a.user)} />, headerHtmlAttributes: { style: { width: "100px" } } },
              { property: d => d.licensekey, template: rctx => <ValueLine ctx={rctx.subCtx(a => a.licensekey)} />, headerHtmlAttributes: { style: { width: "100px" } } },
            ])} />
          }

          {(p.licenseType != null  && p.licenseType.isForAllUsers) && LicenseMessage.TheLicenseTypeCanBeUsedByAllUsers.niceToString()}
        </div>
      </div>

      <hr/>

      <div className="row">
        <div className="col-sm-6">
          <ValueLine ctx={ctxBasic.subCtx(a => a.link)} />
        </div>
        <div className="col-sm-6"> </div>
      </div>
    </div>
  );
}
