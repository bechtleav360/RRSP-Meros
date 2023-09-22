import * as React from 'react'
import { EntityLine, EntityTable, TypeContext, ValueLine } from '@framework/Lines'
import { StatementOfWorkEntity, StatementOfWorkMessage, StatementOfWorkServiceEntity, StatementOfWorkServiceTemplateEntity } from '../Meros.StatementOfWork';
import { TextBlockLine } from './TextBlock';
import { toLite } from '@framework/Signum.Entities';
import { useForceUpdate } from '@framework/Hooks';
import * as Navigator from '@framework/Navigator';
import { toNumberFormat } from '@framework/Reflection';
import { NumericTextBox, isDecimal } from '@framework/Lines/ValueLine';
import { inDB } from '@framework/Finder';

export default function StatementOfWork(p: { ctx: TypeContext<StatementOfWorkEntity> }) {
  const forceUpdate = useForceUpdate();
  var ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  var moneyFormat = toNumberFormat("C");

  function renderNumber(value: number | null, htmlAttributes?: React.HTMLAttributes<HTMLInputElement>): false | React.ReactChild | null | undefined {
    return <div className="form-group form-group-sm">
      <NumericTextBox validateKey={isDecimal} formControlClass="form-control form-control-sm"
        format={moneyFormat}
        onChange={() => { }}
        value={value}
        readonly={true}
        htmlAttributes={htmlAttributes}
      />
    </div>;
  }

  return (
    <div>
      <div className="row">
        <div className="col-sm-3">
          <ValueLine ctx={ctx.subCtx(r => r.name)} />
        {/*  <TextBlockLine ctx={ctx.subCtx(s => s.targetGroup)} parent={toLite(ctx.value, ctx.value.isNew)} propertyRoute={StatementOfWorkEntity.tryPropertyRoute(s => s.targetGroup)!} name={ctx.value.name} />*/}
        </div>
        <div className="col-sm-3">
          <EntityLine ctx={ctx.subCtx(r => r.customer)} create={false} />
        {/*  <TextBlockLine ctx={ctx.subCtx(s => s.areaOfApplication)} parent={toLite(ctx.value, ctx.value.isNew)} propertyRoute={StatementOfWorkEntity.tryPropertyRoute(s => s.areaOfApplication)!} name={ctx.value.name} />*/}
        </div>
        <div className="col-sm-3">
          <ValueLine ctx={ctx.subCtx(r => r.numberOfUsers)} onChange={val => {
            ctx.value.services.forEach(s => {
              s.element.numberOfUsers = val.newValue;
              s.element.modified = true;
            });
            forceUpdate();
          }} />
        {/*  <TextBlockLine ctx={ctx.subCtx(s => s.confidentiality)} parent={toLite(ctx.value, ctx.value.isNew)} propertyRoute={StatementOfWorkEntity.tryPropertyRoute(s => s.confidentiality)!} name={ctx.value.name} />*/}
        </div>
        <div className="col-sm-3">
          <ValueLine ctx={ctx.subCtx(r => r.duration)} />
          <EntityLine ctx={ctx.subCtx(r => r.wordTemplate)} />
        </div>
      </div>
      <EntityTable ctx={ctx.subCtx(s => s.services)} find={false} create
        onCreate={pr => Promise.resolve(StatementOfWorkServiceEntity.New({ numberOfUsers: ctx.value.numberOfUsers }))}
        columns={EntityTable.typedColumns<StatementOfWorkServiceEntity>([
          {
            property: s => s.serviceTemplate,
            template: ectx => <EntityLine ctx={ectx.subCtx(s => s.serviceTemplate)}
              findOptions={{
                queryName: StatementOfWorkServiceTemplateEntity,
                filterOptions: [{ token: StatementOfWorkServiceTemplateEntity.token(s => s.entity), operation: 'IsNotIn', value: ctx.value.services.map(s => s.element.serviceTemplate).notNull() }]
              }}
              onChange={async val => {
                var st = ectx.value.serviceTemplate;
                if (st) {
                  var service = await Navigator.API.fetch(st);
                  ectx.value.ticketPrice = service.ticketPrice;
                  forceUpdate();
                }
              }}
            />,
            headerHtmlAttributes: { style: { width: "12%" } },
          },
          {
            property: s => s.ticketPrice,
            template: ectx => <ValueLine ctx={ectx.subCtx(s => s.ticketPrice)} onChange={forceUpdate} />,
            headerHtmlAttributes: { style: { width: "8%" } },
          },
          {
            property: s => s.numberOfUsers,
            template: ectx => <ValueLine ctx={ectx.subCtx(s => s.numberOfUsers)} onChange={forceUpdate} />,
            headerHtmlAttributes: { style: { width: "8%" } },
          },
          {
            header: <span>{StatementOfWorkMessage.BasicValue.niceToString()} €</span>,
            template: (ectx, row) => renderNumber(ectx.value.ticketPrice * ectx.value.numberOfUsers),
            headerHtmlAttributes: { style: { width: "8%" } },
            footer: renderNumber(ctx.value.services.sum(s => s.element.ticketPrice * s.element.numberOfUsers), { style: { fontWeight: 'bold' } }),
          },
          {
            header: <span>{StatementOfWorkMessage.MonthlyRate.niceToString()} €</span>,
            template: (ectx, row) => renderNumber(ectx.value.ticketPrice * ectx.value.numberOfUsers * 1.2),
            headerHtmlAttributes: { style: { width: "8%" } },
            footer: renderNumber(ctx.value.services.sum(s => s.element.ticketPrice * s.element.numberOfUsers * 1.2), { style: { fontWeight: 'bold' } }),
          },
          {
            header: <span>{StatementOfWorkMessage.AnnualValue.niceToString()} €</span>,
            template: (ectx, row) => renderNumber(ectx.value.ticketPrice * ectx.value.numberOfUsers * 1.2 * 12),
            headerHtmlAttributes: { style: { width: "8%" } },
            footer: renderNumber(ctx.value.services.sum(s => s.element.ticketPrice * s.element.numberOfUsers * 1.2 * 12), { style: { fontWeight: 'bold' } }),
          },
          {
            header: <span>{StatementOfWorkMessage.ContractValue.niceToString()} €</span>,
            template: (ectx, row) => renderNumber(ectx.value.ticketPrice * ectx.value.numberOfUsers * 1.2 * 12 * ctx.value.duration),
            headerHtmlAttributes: { style: { width: "8%" } },
            footer: renderNumber(ctx.value.services.sum(s => s.element.ticketPrice * s.element.numberOfUsers * 1.2 * 12 * ctx.value.duration), { style: { fontWeight: 'bold' } }),
          },
          {
            property: s => s.requiredStaff,
            template: ectx => <ValueLine ctx={ectx.subCtx(s => s.requiredStaff)} onChange={forceUpdate} />,
            headerHtmlAttributes: { style: { width: "8%" } },
            footer: renderNumber(ctx.value.services.sum(s => s.element.requiredStaff), { style: { fontWeight: 'bold' } }),
          },
          {
            header: <span>{StatementOfWorkMessage.StaffBasicValue.niceToString()} €</span>,
            template: (ectx, row) => renderNumber(ectx.value.requiredStaff * ctx.value.perDayPrice),
            headerHtmlAttributes: { style: { width: "8%" } },
            footer: renderNumber(ctx.value.services.sum(s => s.element.requiredStaff * ctx.value.perDayPrice), { style: { fontWeight: 'bold' } }),
          },
          {
            header: <span>{StatementOfWorkMessage.StaffMonthlyRate.niceToString()} €</span>,
            template: (ectx, row) => renderNumber(ectx.value.requiredStaff * ctx.value.perDayPrice * 21),
            headerHtmlAttributes: { style: { width: "8%" } },
            footer: renderNumber(ctx.value.services.sum(s => s.element.requiredStaff * ctx.value.perDayPrice * 21), { style: { fontWeight: 'bold' } }),
          },
          {
            header: <span>{StatementOfWorkMessage.StaffAnnualValue.niceToString()} €</span>,
            template: (ectx, row) => renderNumber(ectx.value.requiredStaff * ctx.value.perDayPrice * 21 * 12),
            headerHtmlAttributes: { style: { width: "8%" } },
            footer: renderNumber(ctx.value.services.sum(s => s.element.requiredStaff * ctx.value.perDayPrice * 21 * 12), { style: { fontWeight: 'bold' } }),
          },
          {
            header: <span>{StatementOfWorkMessage.StaffContractValue.niceToString()} €</span>,
            template: (ectx, row) => renderNumber(ectx.value.requiredStaff * ctx.value.perDayPrice * 21 * 12 * ctx.value.duration),
            headerHtmlAttributes: { style: { width: "8%" } },
            footer: renderNumber(ctx.value.services.sum(s => s.element.requiredStaff * ctx.value.perDayPrice * 21 * 12 * ctx.value.duration), { style: { fontWeight: 'bold' } }),
          },
        ])} />
      <div className="d-flex" style={{ float: 'right' }}><strong>{StatementOfWorkMessage.ContractStartingFee.niceToString()}</strong>&nbsp; {renderNumber(ctx.value.services.sum(s => s.element.ticketPrice * s.element.numberOfUsers * 2), { style: { fontWeight: 'bold' } })}</div>

    </div>
  );
}

