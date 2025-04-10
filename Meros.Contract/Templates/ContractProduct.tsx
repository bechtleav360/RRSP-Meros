import * as React from 'react'
import { AutoLine, EntityStrip, RenderEntity, TypeContext } from '@framework/Lines'
import { ContractMessage, ContractProductEntity, ContractProductMessage, ProductActivationEntity, ProductPhysicalPlaceEmbedded } from '../Meros.Contract';
import { Tabs, Tab } from 'react-bootstrap';
import { SearchControl, SearchValueLine } from '../../../Framework/Signum/React/Search';
import { useAPI, useForceUpdate } from '../../../Framework/Signum/React/Hooks';
import { Finder } from '../../../Framework/Signum/React/Finder';
import { UserEntity } from '../../../Framework/Extensions/Signum.Authorization/Signum.Authorization';

export default function ContractProduct(p: { ctx: TypeContext<ContractProductEntity>, currency: string, onChangeValues: () => void }): React.JSX.Element {
  const ctx = p.ctx.subCtx({ labelColumns: 3 });
  const ctxBasic = ctx.subCtx({ formGroupStyle: "Basic" });

  var initialValue = (ctx.value.isNew) ? 0 : useAPI(() => Finder.getResultTable({
    queryName: ContractProductEntity,
    filterOptions: [
      { token: ContractProductEntity.token(c => c.entity.contract), value: ctx.value.contract },
      { token: ContractProductEntity.token(c => c.entity.productName), value: ctx.value.productName },
    ],
    groupResults: true,
    columnOptionsMode: 'ReplaceAll',
    columnOptions: [{ token: ContractProductEntity.token(c => c.entity.physicalPlace!.users).count() }]
  }).then(result => result.rows.first().columns[0] as number), []);

  var [userTab, setUserTab] = React.useState(false);
  React.useEffect(() => {
    if (ctx.value.productType == "Publication")
      setUserTab(true);
    else if (ctx.value.accessType == "SSO" || ctx.value.accessType == "LoginInformation" || ctx.value.accessType == "PhysicalDevice")
      setUserTab(true);
    else
      setUserTab(false);
  }, [ctx.value.accessType, ctx.value.productType]);

  return (
    <div>
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctxBasic.subCtx(a => a.productName)} onChange={p.onChangeValues} mandatory />
          <AutoLine ctx={ctxBasic.subCtx(a => a.productType)} onChange={p.onChangeValues} mandatory />
          {ctx.value.productType == "Publication" && <AutoLine ctx={ctxBasic.subCtx(a => a.productVersion)} onChange={p.onChangeValues} mandatory /> }
          <AutoLine ctx={ctxBasic.subCtx(a => a.quantityOfProducts)} onChange={p.onChangeValues} />
          <AutoLine ctx={ctxBasic.subCtx(a => a.totalAmount)} format="currency" unit={p.currency} />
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
        {ctx.value.productType != "Publication" &&
          <Tab eventKey="data" title={ContractProductMessage.Data.niceToString()}>
            <div className="row">
              <div className="col-sm-12">
                  <AutoLine ctx={ctxBasic.subCtx(a => a.accessType)} mandatory onChange={useForceUpdate()} />
              </div>
            </div>
          </Tab>
          }
          {ctx.value.productType != "Publication" && !userTab &&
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
          {userTab &&
            <Tab eventKey="user" title={ContractProductMessage.Users.niceToString()}>
              <div className="row">
                <div className="col-sm-6">
                  {(ctx.value.physicalPlace && ctx.value.physicalPlace!.users.length >= 10) &&
                    <SearchValueLine ctx={ctx.subCtx({ labelColumns: 8 })}
                      initialValue={initialValue}
                      findOptions={{
                        queryName: UserEntity,
                        filterOptions: [
                          { token: UserEntity.token(c => c.entity).expression("ContractProducts").any(), value: ctx.value },
                        ],
                        columnOptions: [
                          { token: UserEntity.token(c => c.entity.userName) },
                        ],
                        columnOptionsMode: "ReplaceAll"
                      }} />
                  }
                  <EntityStrip ctx={ctxBasic.subCtx(a => a.physicalPlace!.users)} vertical />
                </div>
              </div>
            </Tab>
          }
      </Tabs>
      }
  </div>
  );
}
