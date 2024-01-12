import * as React from 'react'
import { TypeContext, AutoLine, TextAreaLine, PropertyRoute } from '@framework/Lines';
import { InvestmentEntity, InvestmentMessage, OrderPositionInvestmentMixin } from '../Meros.Investment';
import { EntityLink, SearchValue, SearchValueLine } from '@framework/Search';
import { useInDB } from '@framework/Finder';
//import * as HelpClient from '@extensions/Signum.Help/HelpClient';
import { OrderPositionEntity } from '../../Meros.Project/Orders/Meros.Project.Orders';
import { WorkLogEntity } from '../../Meros.WorkLogs/Meros.WorkLogs';
import { useAPIWithReload } from '@framework/Hooks';

export default function Investment(p: { ctx: TypeContext<InvestmentEntity> }) {
  var ctx = p.ctx.subCtx({ labelColumns: 4, readOnly: p.ctx.value.state != 'Draft' && p.ctx.value.state != 'Rejected' ? true : undefined });

  var ctxBasic = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  //var [typeHelp, reloadTypeHelp] = useAPIWithReload(() => HelpClient.API.type(ctx.value.Type), []);

  var next = useInDB(ctx.value, InvestmentEntity.token(i => i.entity).expression<InvestmentEntity>("Next"));

  // function getHelp(route: PropertyRoute) : string {    
  //   var help = typeHelp?.properties.single(pr => pr.element.property.path == route.propertyPath()).element;
  //   return help?.description ?? "Help is not defined";
  // }

  return (
    <div>
      {ctx.value.rejectComment && <div className="alert alert-warning my-1">{ctx.value.rejectComment}</div>}
      {(ctx.value.previous || next) && <div className="d-flex mb-2">
        {ctx.value.previous && <EntityLink lite={ctx.value.previous} >{InvestmentEntity.nicePropertyName(i => i.previous)}</EntityLink>}
        {next && <EntityLink style={{ marginLeft: 'auto' }} lite={next} >{InvestmentMessage.Next.niceToString()}</EntityLink>}
      </div>}
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(b => b.project)} readOnly 
            //formGroupHtmlAttributes={{title: getHelp(InvestmentEntity.tryPropertyRoute(i => i.project)!)}} 
            />
          <AutoLine ctx={ctx.subCtx(b => b.title)} />
          <AutoLine ctx={ctx.subCtx(b => b.projectName)} />
          <AutoLine ctx={ctx.subCtx(b => b.projectManager)} />
          <AutoLine ctx={ctx.subCtx(b => b.plannedStartDate)} />
          <AutoLine ctx={ctx.subCtx(b => b.plannedEndDate)} />
          <AutoLine ctx={ctx.subCtx(b => b.members)} />
        </div>
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(b => b.requestDate)} />
          <AutoLine ctx={ctx.subCtx(b => b.requester)} readOnly />
          <AutoLine ctx={ctx.subCtx(b => b.state)} readOnly />
          <AutoLine ctx={ctx.subCtx(b => b.approver)} readOnly />
          <AutoLine ctx={ctx.subCtx(b => b.totalHours)} />
          <AutoLine ctx={ctx.subCtx(b => b.generatedFile)} readOnly />
          <AutoLine ctx={ctx.subCtx(b => b.attachments)} />
          <div>
          </div>
          <div className="row">
            <div className="col-sm-8">
              {!ctx.value.isNew && <SearchValueLine ctx={ctx.subCtx({ labelColumns: 6 })} valueToken={InvestmentEntity.token(i => i.entity).expression("Used")} />}
              {!ctx.value.isNew && <SearchValueLine ctx={ctx.subCtx({ labelColumns: 6 })} valueToken={InvestmentEntity.token(i => i.entity).expression("Consumed")} />}
            </div>
            <div className="col-sm-4">
              {!ctx.value.isNew && <SearchValueLine ctx={ctx.subCtx({ labelColumns: 8 })} findButton={false} isLink findOptions={{
                queryName: OrderPositionEntity,
                filterOptions: [{ token: OrderPositionEntity.token(op => op.entity).mixin(OrderPositionInvestmentMixin).append(op => op.investment), value: ctx.value }]
              }} />}
              {!ctx.value.isNew && <SearchValueLine ctx={ctx.subCtx({ labelColumns: 8 })} findButton={false} isLink findOptions={{
                queryName: WorkLogEntity,
                filterOptions: [{ token: WorkLogEntity.token(op => op.entity.billable?.orderPosition.entity).mixin(OrderPositionInvestmentMixin).append(op => op.investment), value: ctx.value }]
              }} />}
            </div>
          </div>
        </div>
      </div>
      <fieldset>
        <legend>Business Case</legend>
        <div className='row'>
          <div className='col-sm-6'>
            <AutoLine ctx={ctxBasic.subCtx(b => b.description)} />
            <AutoLine ctx={ctxBasic.subCtx(b => b.initialSituation)} mandatory />
            <AutoLine ctx={ctxBasic.subCtx(b => b.targetSituation)} mandatory />
            <AutoLine ctx={ctxBasic.subCtx(b => b.addedValue)} mandatory />
          </div>
          <div className='col-sm-6'>
            <AutoLine ctx={ctxBasic.subCtx(b => b.affectedComponentsAndOrProcesses)} mandatory />
            <AutoLine ctx={ctxBasic.subCtx(b => b.solutionVariants)} mandatory />
            <AutoLine ctx={ctxBasic.subCtx(b => b.solution)} mandatory />
            <AutoLine ctx={ctxBasic.subCtx(b => b.risk)} mandatory />
          </div>
        </div>
      </fieldset>
    </div>
  );
}


