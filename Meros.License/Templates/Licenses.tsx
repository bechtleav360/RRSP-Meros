import * as React from 'react'
import { ValueLine, EntityLine, EntityCombo, EntityStrip, TypeContext, EntityTabRepeater } from '@framework/Lines'
import { Tabs, Tab } from 'react-bootstrap';
import { LicenseEntity, LicenseInvoiceEntity, LicenseMessage, LicenseProductEntity } from '../Agile360.License';
import { FileLine } from '@extensions/Signum.Files/Components/FileLine';
import { SearchControl } from '@framework/Search';
import { useForceUpdate } from '@framework/Hooks';
import DocumentRenderer from './DocumentRenderer';
import './License.css';
import { DateTime } from 'luxon';
import LicenseProduct from './LicenseProduct';

export default function License(p: { ctx: TypeContext<LicenseEntity> }) {
  const ctx = p.ctx.subCtx({ labelColumns: 3 });
  const ctxBasic = p.ctx.subCtx({ formGroupStyle: "Basic" });
  const forceUpdate = useForceUpdate();

  function checkProductQuantity() {
    if (ctx.value.licenseType.isForAllUsers)
      ctx.value.products.forEach(a => a.element.quantity = 0);
    forceUpdate();
  }

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <ValueLine ctx={ctx.subCtx(a => a.name)} mandatory />
          <ValueLine ctx={ctx.subCtx(a => a.orderDate)} mandatory />
          <EntityCombo ctx={ctx.subCtx(a => a.licenseType)} onChange={() => { checkProductQuantity(); }} mandatory />
        </div>
        <div className="col-sm-6">
          <EntityLine ctx={ctx.subCtx(a => a.issuer)} mandatory />
          <EntityStrip ctx={ctx.subCtx(a => a.personInCharge)} mandatory />
          <ValueLine ctx={ctx.subCtx(a => a.doNotNotify)} />
        </div>
      </div>

      <br />
      <div className="row">
        <div className="col-sm-6">
          <FileLine ctx={ctx.subCtx(a => a.investmentRequest)} onChange={() => { forceUpdate(); }} />
        </div>
        <div className="col-sm-6">
          <FileLine ctx={ctx.subCtx(a => a.licenseKeyFile)} />
          <ValueLine ctx={ctx.subCtx(a => a.licenseKeyValue)} />
        </div>
      </div>

      <fieldset>
        <legend>Optional Data</legend>
        <div className="row">
          <div className="col-sm-6">
            <ValueLine ctx={ctx.subCtx(a => a.optionalData.accountUser)} onChange={() => { forceUpdate(); }} />
            <EntityLine ctx={ctx.subCtx(a => a.optionalData.useCase)} />
            <ValueLine ctx={ctx.subCtx(a => a.optionalData.justification)} />
            <ValueLine ctx={ctx.subCtx(a => a.optionalData.description)} />
          </div>
          <div className="col-sm-6">
            {ctx.value.optionalData.accountUser != "" && <ValueLine ctx={ctx.subCtx(a => a.optionalData.accountPassword)} />}
            <ValueLine ctx={ctx.subCtx(a => a.optionalData.link)} />
            <ValueLine ctx={ctx.subCtx(a => a.optionalData.requirement)} />
            <ValueLine ctx={ctx.subCtx(a => a.optionalData.comment)} />
          </div>
        </div>
      </fieldset>
      <br />


      <Tabs unmountOnExit mountOnEnter>
        <Tab eventKey="creatinginvoices" title={LicenseMessage.Invoices.niceToString()}>
          <fieldset>
            <legend>Invoice Settings</legend>
            <div className="row">
              <div className="col-sm-9">
                <ValueLine ctx={ctx.subCtx(a => a.renewType)} onChange={() => {
                  if (ctx.value.renewType == "LifetimeLicense" || ctx.value.renewType == "LifetimeWithLimitMaintenance") {
                    ctx.value.renewIn = null;
                    ctx.value.expirationDate = null;
                    ctx.value.modified = true;
                  }
                  forceUpdate();
                }} />
              </div>
              <div className="col-sm-3">
                {(ctx.value.renewType == "AutomaticRenew" || ctx.value.renewType == "ManualRenew") &&
                  <ValueLine ctx={ctxBasic.subCtx(a => a.isPricePerUser)} mandatory />
                }
              </div>
            </div>
            {(ctx.value.renewType == "AutomaticRenew" || ctx.value.renewType == "ManualRenew") &&
              <div className="row">
                <div className="col-sm-3">
                  <ValueLine ctx={ctxBasic.subCtx(a => a.renewIn)} mandatory onChange={() => {
                    ctxBasic.value.expirationDate = ctxBasic.value.renewIn == null ? null : DateTime.now().startOf("day").plus({ month: ctxBasic.value.renewIn }).toISODate();
                    ctxBasic.value.modified = true;
                    forceUpdate();
                  }} />
                </div>
                <div className="col-sm-3">
                  <ValueLine ctx={ctxBasic.subCtx(a => a.expirationDate)} mandatory />
                </div>
                <div className="col-sm-3">
                  <EntityLine ctx={ctxBasic.subCtx(a => a.nextPaymentMode)} mandatory={ctx.value.renewType == "AutomaticRenew"} />
                </div>
                <div className="col-sm-3">
                  <ValueLine ctx={ctxBasic.subCtx(a => a.nextInvoicePrice)} mandatory={ctx.value.renewType == "AutomaticRenew"}/>
                </div>
              </div>
            }
          </fieldset>
          {(!ctx.value.isNew) &&
            <SearchControl
              deps={[ctx.value]}
              findOptions={{
                queryName: LicenseInvoiceEntity,
                filterOptions: [
                  { token: LicenseInvoiceEntity.token(li => li.license), value: ctx.value },
              ],
              columnOptionsMode: "Remove",
              columnOptions: [
                { token: LicenseInvoiceEntity.token(li => li.id) },
                { token: LicenseInvoiceEntity.token(li => li.license) },
              ],
              }}
            />
          }
        </Tab>

        <Tab eventKey="licensing" title={ctx.niceName(a => a.products)}>
          {(ctx.value.licenseType != null) && <EntityTabRepeater
              avoidFieldSet
            ctx={ctx.subCtx(a => a.products)}
            getTitle={(pctx: TypeContext<LicenseProductEntity>) => <span>{pctx.value.name} <strong>({pctx.value.licensekeyForUsers.length}/{pctx.value.quantity})</strong></span>}
              onChange={() => forceUpdate()}
            getComponent={(pctx: TypeContext<LicenseProductEntity>) => <LicenseProduct ctx={pctx} licenseType={ctx.value.licenseType} onChangeValues={forceUpdate} />}
            />
          }
        </Tab>

        {(ctx.value.investmentRequest) && <Tab eventKey="documentpreview" title={LicenseEntity.nicePropertyName(l => l.investmentRequest)}>
          <DocumentRenderer ctx={ctx.subCtx(l => l)} />
        </Tab>
        }
      </Tabs>
    </div>
  );
}
