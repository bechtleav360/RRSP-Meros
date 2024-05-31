import * as React from 'react'
import { AutoLine, EntityStrip, RenderEntity, TypeContext } from '@framework/Lines'
import { ContractMessage, ContractProductEntity, ContractProductMessage, ProductActivationEntity } from '../Meros.Contract';
import { Tabs, Tab } from 'react-bootstrap';
import { SearchControl } from '../../../Framework/Signum/React/Search';

export default function ContractProduct(p: { ctx: TypeContext<ContractProductEntity>, onChangeValues: () => void }) {
  const ctx = p.ctx.subCtx({ labelColumns: 3 });
  const ctxBasic = ctx.subCtx({ formGroupStyle: "Basic" });

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctxBasic.subCtx(a => a.productName)} onChange={p.onChangeValues} mandatory />
          <AutoLine ctx={ctxBasic.subCtx(a => a.productType)} onChange={p.onChangeValues} mandatory />
          {ctx.value.productType == "Publication" && <AutoLine ctx={ctxBasic.subCtx(a => a.productVersion)} onChange={p.onChangeValues} mandatory /> }
          <AutoLine ctx={ctxBasic.subCtx(a => a.quantityOfProducts)} onChange={p.onChangeValues} />
          <AutoLine ctx={ctxBasic.subCtx(a => a.totalAmount)} />
        </div>
        <div className="col-sm-6">
        </div>
      </div>

      {(ctx.value.productType && ctx.value.isNew && ctx.value.productType == "Publication") &&  <div className="row"><div className="col-sm-6"><div className="callout-contract">{ContractMessage.PleaseSaveFirstBeforeAccessing0.niceToString(ContractProductEntity.nicePropertyName(a => a.physicalPlace))}</div></div></div>}
      {(ctx.value.productType && ctx.value.isNew && ctx.value.productType != "Publication") && <div className="row"><div className="col-sm-6"><div className="callout-contract">{ContractMessage.PleaseSaveFirstBeforeAccessing0.niceToString(ContractProductMessage.ProductActivation.niceToString())}</div></div></div>}
      {(ctx.value.productType && !ctx.value.isNew) && 
      <Tabs unmountOnExit mountOnEnter>
        {ctx.value.productType == "Publication" &&
          <Tab eventKey="place" title={ContractProductEntity.nicePropertyName(a => a.physicalPlace)} >
            <div className="row">
              <div className="col-sm-6">
                <AutoLine ctx={ctxBasic.subCtx(a => a.physicalPlace?.street)} />
                <AutoLine ctx={ctxBasic.subCtx(a => a.physicalPlace?.postalCode)} />
                <AutoLine ctx={ctxBasic.subCtx(a => a.physicalPlace?.description)} />
              </div>
              <div className="col-sm-6">
                <AutoLine ctx={ctxBasic.subCtx(a => a.physicalPlace?.houseNumber)} />
                <AutoLine ctx={ctxBasic.subCtx(a => a.physicalPlace?.place)} />
              </div>
            </div>
          </Tab>
        }
        {ctx.value.productType == "Publication" &&
          <Tab eventKey="user" title={ContractProductMessage.Users.niceToString()}>
            <div className="row">
              <div className="col-sm-6">
                {ctx.value.physicalPlace && <EntityStrip ctx={ctxBasic.subCtx(a => a.physicalPlace!.users)} vertical />}
              </div>
            </div>
          </Tab>
        }
        {ctx.value.productType != "Publication" &&
          <Tab eventKey="data" title={ContractProductMessage.Data.niceToString()}>
            <div className="row">
              <div className="col-sm-12">
                <AutoLine ctx={ctxBasic.subCtx(a => a.accessType)} mandatory />
              </div>
            </div>
          </Tab>
        }
        {ctx.value.productType != "Publication" &&
          <Tab eventKey="activation" title={ContractProductMessage.ProductActivation.niceToString()}>
            <div className="row">
              <div className="col-sm-6">
                  <SearchControl
                    findOptions={{
                      queryName: ProductActivationEntity,
                      filterOptions: [
                        { token: ProductActivationEntity.token(a => a.product), value: ctx.value },
                      ],
                    }}
                  />
              </div>
            </div>
          </Tab>
        }
      </Tabs>
      }
  </div>
  );
}
