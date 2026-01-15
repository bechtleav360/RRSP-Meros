import * as React from 'react'
import { EntityTable, TypeContext, AutoLine } from '@framework/Lines';
import { useAPI, useForceUpdate } from '@framework/Hooks';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { JavascriptMessage, MList, MListElement, newMListElement } from '@framework/Signum.Entities';
import { toNumberFormat } from '@framework/Reflection';
import { roundTwoDecimals } from '@framework/Globals';
import { RiskCategoryEntity, RiskCategoryTableEntity, RiskCategoryTableMessage, RiskCellEmbedded, RiskRangeEmbedded } from '../Meros.Risk';
import { Finder } from '../../../Framework/Signum/React/Finder';

export default function RiskCategoryTable(p: { ctx: TypeContext<RiskCategoryTableEntity> }): React.JSX.Element | string {
  const forceUpdate = useForceUpdate();
  const isUsed = useAPI(() => p.ctx.value.isNew ? Promise.resolve(true) :
    Finder.inDB<boolean>(p.ctx.value, RiskCategoryTableEntity.token(c => c.entity).expression("IsUsed")), [p.ctx.value]);
  if (isUsed === undefined)
    return JavascriptMessage.loading.niceToString();

  var ctx = p.ctx.subCtx({ readOnly: isUsed ? true : undefined });
  return (
    <div>
      <AutoLine ctx={ctx.subCtx(c => c.name)} />
      <div className="row">
        <div className="col-sm-4">
          <RiskRangeEditor mlistCtx={ctx.subCtx(b => b.probabilityRanges)} onChange={forceUpdate} />
        </div>
        <div className="col-sm-4">
          <RiskRangeEditor mlistCtx={ctx.subCtx(b => b.impactRanges)} onChange={forceUpdate} />
        </div>
        <div className="col-sm-4">
          <EntityTable ctx={ctx.subCtx(b => b.categories)} create find={false} move={false} onChange={forceUpdate}
            columns={[
              {
                property: p => p.name,
                template: (ectx) => <AutoLine ctx={ectx.subCtx(p => p.name)} />,
                headerHtmlAttributes: { style: { width: "40%" } },
              },
              {
                property: p => p.color,
                template: (ectx) => <div className="d-flex align-items-center"> <AutoLine ctx={ectx.subCtx(p => p.color)} onChange={forceUpdate} />&nbsp; {ectx.value.color && <FontAwesomeIcon aria-hidden={true} icon="circle" color={ectx.value.color} />}</div>,
              },
              {
                property: p => p.fontColor,
                template: (ectx) => <div className="d-flex align-items-center"> <AutoLine ctx={ectx.subCtx(p => p.fontColor)} onChange={forceUpdate} />&nbsp; {ectx.value.fontColor && <FontAwesomeIcon aria-hidden={true} icon="circle" color={ectx.value.fontColor} />}</div>,
              }]
            }
          />
        </div>
      </div>

      {!isUsed && <button type="button" className="btn btn-primary my-2" onClick={() => {
        var e = ctx.value;
        var maxPro = e.probabilityRanges.length - 1;
        var maxImp = e.impactRanges.length - 1;
        var maxCat = e.categories.length - 1;

        e.cells = e.probabilityRanges
          .orderByDescending(prob => prob.element.maxValue)
          .flatMap((_, pi) =>
            e.impactRanges.map((_, ii) => {
              const reverseIndex = e.probabilityRanges.length - 1 - pi;

              return newMListElement(RiskCellEmbedded.New({
                probability: reverseIndex,
                impact: ii,
                category: Math.floor(((reverseIndex + ii) / (maxPro + maxImp)) * maxCat),
              }));
            })
          );
        ctx.value.modified = true;
        forceUpdate();
      }}>{RiskCategoryTableMessage.CalculateCategories.niceToString()} </button>}


      {!ctx.value.isNew && ctx.value.impactRanges.length >= 1 && ctx.value.probabilityRanges.length >= 1 && ctx.value.categories.length >= 1 &&
        <RiskCategoryTableViewer entity={ctx.value} cellContent={cc => <button className="btn btn-block" style={{ width: "100%", color: (cc.category?.fontColor ?? undefined) }} onClick={() => {

          var cell = cc.cell;

          if (!cell) {
            ctx.value.cells.push(newMListElement(cell = RiskCellEmbedded.New({ category: 0, impact: cc.impactIndex, probability: cc.probabilityIndex })));
          }

          cell.category = (cell.category + 1) % ctx.value.categories.length;
          cell.modified = true;

          forceUpdate();
        }}>{cc.category?.name ?? " - none -"}</button>} />}
    </div>
  );
}

interface CellContext {
  probability: RiskRangeEmbedded;
  probabilityIndex: number;
  impact: RiskRangeEmbedded;
  impactIndex: number;
  cell?: RiskCellEmbedded;
  category?: RiskCategoryEntity;
}

export function RiskCategoryTableViewer(p: {
  entity: RiskCategoryTableEntity;
  cellContent: (cc: CellContext) => React.ReactElement<any>;
}): React.JSX.Element {
  var entity = p.entity;
  var format = toNumberFormat("p0");

  return (
    <div>
      <table className="table ">
        <tbody>
          <tr className="text-center">
            <th rowSpan={entity.probabilityRanges.length + 1} style={{ borderWidth: 0 }}>
              <div style={{ width: 0, whiteSpace: 'nowrap' }} >
                <div style={{ transform: `translate(5px, ${entity.probabilityRanges.length * 30}px) rotate(-90deg)` }}>
                  <span><strong>{RiskCategoryTableMessage.Probability.niceToString()}</strong></span>
                </div>
              </div>
            </th>
          </tr>
          {
            entity.probabilityRanges.orderByDescending(prob => prob.element.maxValue).map((prob, i) => <tr key={prob.rowId} >
              <th className="text-end" scope="row" style={{ borderWidth: 0, width:"120px" }} >
                {`${prob.element.name ?? ""} ${format.format(prob.element.minValue)} - ${format.format(prob.element.maxValue)}`}
              </th>
              {entity.impactRanges.map((impact, j) => {
                var reverseIndex = entity.probabilityRanges.length - 1 - i;
                var cell = entity.cells.firstOrNull(c => c.element.probability == reverseIndex && c.element.impact == j)?.element;
                var category = cell ? entity.categories[cell.category]?.element : undefined;
                return (
                  <td key={impact.rowId} className="text-center" scope="col" style={{ backgroundColor: category?.color, borderWidth: "1px" }}>
                    {p.cellContent({
                      probability: prob.element,
                      probabilityIndex: reverseIndex,
                      impact: impact.element,
                      impactIndex: j,
                      cell: cell,
                      category: category
                    })}
                  </td>
                );
              })
              }

            </tr>)
          }
          <tr className="text-center" >
            <th style={{ borderWidth: 0 }} />
            <th scope="col" style={{ borderWidth: 0 }}></th>
            {
              entity.impactRanges.map(i =>
                <th key={i.rowId} scope="col" style={{ borderWidth: 0, paddingTop:0 }} >
                  {`${i.element.name ?? ""} ${format.format(i.element.minValue)} - ${format.format(i.element.maxValue)}`}
                </th>
              )
            }
          </tr>
          <tr className="text-center">
            <th colSpan={2} style={{ borderWidth: 0 }} />
            <th scope="col " style={{ borderWidth: 0 }} colSpan={entity.impactRanges.length + 1} >{RiskCategoryTableMessage.Impact.niceToString()}</th>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

function RiskRangeEditor(p: { mlistCtx: TypeContext<MList<RiskRangeEmbedded>>, onChange: () => void }) {
  var mlist = p.mlistCtx.value;
  return <EntityTable ctx={p.mlistCtx} onChange={p.onChange} move={false}
    onCreate={() => {
      var len = mlist.length;
      if (len == 0)
        return Promise.resolve(RiskRangeEmbedded.New({ minValue: 0, maxValue: 1 }));

      mlist.last().element.maxValue = null!;
      return Promise.resolve(RiskRangeEmbedded.New({ minValue: null!, maxValue: 1 }));
    }}

    remove={item => (item as RiskRangeEmbedded).maxValue == 1}

    onRemove={() => {
      var len = mlist.length;
      if (len > 1) {
        mlist[len - 2]!.element.maxValue = 1;
        p.onChange();
      }
      return Promise.resolve(true);
    }}

    columns={[
      {
        property: p => p.name,
        template: (ectx) => <AutoLine ctx={ectx.subCtx(p => p.name)} />,
      },
      {
        property: p => p.minValue,
        template: (ectx) => <AutoLine ctx={ectx.subCtx(p => p.minValue)} readOnly />,
      },
      {
        property: p => p.maxValue,
        template: (ectx, row) => <AutoLine ctx={ectx.subCtx(p => p.maxValue)}
          readOnly={mlist.length <= 1 || row.props.index == (mlist.length - 1) ? true : undefined}
          onChange={val => {
            var next = mlist[row.props.index + 1];

            if (next) {
              next.element.minValue = roundTwoDecimals(val.newValue + 0.010);
              next.element.modified = true;
              p.onChange();
            }
          }} />,
      }]
    }
  />

}
