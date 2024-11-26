import * as React from 'react'
import { TypeContext, AutoLine, TextAreaLine, PropertyRoute } from '@framework/Lines';
import { InvestmentEntity, InvestmentMessage, OrderPositionInvestmentMixin } from '../Meros.Investment';
import { EntityLink, SearchValue, SearchValueLine } from '@framework/Search';
import { Finder } from '@framework/Finder';
import { OrderPositionEntity } from '../../Meros.Project/Orders/Meros.Project.Orders';
import { WorkLogEntity } from '../../Meros.WorkLogs/Meros.WorkLogs';
import { useAPIWithReload } from '@framework/Hooks';
import HtmlEditorLine from '@extensions/Signum.HtmlEditor/HtmlEditorLine';
import { HelpIcon } from '@extensions/Signum.Help/HelpWidget';

export default function Investment(p: { ctx: TypeContext<InvestmentEntity> }): React.JSX.Element {
  var readOnly = p.ctx.value.state != 'Draft' && p.ctx.value.state != 'Rejected' && p.ctx.value.state != 'Generated' ? true : undefined;
  var ctx = p.ctx.subCtx({ labelColumns: 4, readOnly: readOnly });
  var next = Finder.useInDB(ctx.value, InvestmentEntity.token(i => i.entity).expression<InvestmentEntity>("Next"));

  return (
    <div>
      {ctx.value.rejectComment && <div className="alert alert-warning my-1">{ctx.value.rejectComment}</div>}
      {(ctx.value.previous || next) && <div className="d-flex mb-2">
        {ctx.value.previous && <EntityLink lite={ctx.value.previous} >{InvestmentEntity.nicePropertyName(i => i.previous)}</EntityLink>}
        {next && <EntityLink style={{ marginLeft: 'auto' }} lite={next} >{InvestmentMessage.Next.niceToString()}</EntityLink>}
      </div>}
      <div className="row">
        <div className="col-sm-6">
          <AutoLine ctx={ctx.subCtx(b => b.project)} readOnly />
          <AutoLine ctx={ctx.subCtx(b => b.orderProject)} readOnly />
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
        <label>{InvestmentEntity.nicePropertyName(t => t.description)} <HelpIcon ctx={ctx.subCtx(p => p.description)}/> </label>
        <HtmlEditorLine readOnly={ctx.readOnly} ctx={ctx.subCtx(p => p.description, { formGroupStyle: 'None' })} mandatory />
        <br/>

        <label>{InvestmentEntity.nicePropertyName(t => t.initialSituation)} <HelpIcon ctx={ctx.subCtx(p => p.initialSituation)}/> </label>
        <HtmlEditorLine readOnly={ctx.readOnly} ctx={ctx.subCtx(p => p.initialSituation, { formGroupStyle: 'None' })} mandatory />
        <br/>

        <label>{InvestmentEntity.nicePropertyName(t => t.targetSituation)} <HelpIcon ctx={ctx.subCtx(p => p.targetSituation)}/></label>
        <HtmlEditorLine readOnly={ctx.readOnly} ctx={ctx.subCtx(p => p.targetSituation, { formGroupStyle: 'None' })} mandatory />
        <br/>

        <label>{InvestmentEntity.nicePropertyName(t => t.addedValue)} <HelpIcon ctx={ctx.subCtx(p => p.addedValue)}/> </label>
        <HtmlEditorLine readOnly={ctx.readOnly} ctx={ctx.subCtx(p => p.addedValue, { formGroupStyle: 'None' })} mandatory />
        <br/>

        <label>{InvestmentEntity.nicePropertyName(t => t.affectedComponentsAndOrProcesses)} <HelpIcon ctx={ctx.subCtx(p => p.affectedComponentsAndOrProcesses)}/></label>
        <HtmlEditorLine readOnly={ctx.readOnly} ctx={ctx.subCtx(p => p.affectedComponentsAndOrProcesses, { formGroupStyle: 'None' })} mandatory />
        <br/>

        <label>{InvestmentEntity.nicePropertyName(t => t.solutionVariants)} <HelpIcon ctx={ctx.subCtx(p => p.solutionVariants)}/></label>
        <HtmlEditorLine readOnly={ctx.readOnly} ctx={ctx.subCtx(p => p.solutionVariants, { formGroupStyle: 'None' })} mandatory />
        <br/>

        <label>{InvestmentEntity.nicePropertyName(t => t.solution)} <HelpIcon ctx={ctx.subCtx(p => p.solution)}/></label>
        <HtmlEditorLine readOnly={ctx.readOnly} ctx={ctx.subCtx(p => p.solution, { formGroupStyle: 'None' })} mandatory />
        <br/>

        <label>{InvestmentEntity.nicePropertyName(t => t.risk)} <HelpIcon ctx={ctx.subCtx(p => p.risk)}/></label>
        <HtmlEditorLine readOnly={ctx.readOnly} ctx={ctx.subCtx(p => p.risk, { formGroupStyle: 'None' })} mandatory />
      </fieldset>
    </div>
  );
}


