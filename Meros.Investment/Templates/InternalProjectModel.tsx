import * as React from 'react'
import { TypeContext, AutoLine, TextAreaLine } from '@framework/Lines';
import { InternalProjectModel, InvestmentEntity, InvestmentMessage, OrderPositionInvestmentMixin } from '../Meros.Investment';
import { EntityLink, SearchValue, SearchValueLine } from '@framework/Search';
import { Finder } from '@framework/Finder';
import { OrderPositionEntity, OrderProjectEntity } from '../../Meros.Project/Orders/Meros.Project.Orders';
import { WorkLogEntity } from '../../Meros.WorkLogs/Meros.WorkLogs';

export default function InternalProject(p: { ctx: TypeContext<InternalProjectModel> }): React.JSX.Element {
  var ctx = p.ctx.subCtx({ formGroupStyle: 'Basic' });
  return (
    <div>
      <fieldset>
        <legend>{OrderPositionEntity.niceName()}</legend>
        <AutoLine ctx={ctx.subCtx(b => b.role)} />
        <AutoLine ctx={ctx.subCtx(b => b.orderReference)} />
      </fieldset>
      <fieldset>
        <legend>{OrderProjectEntity.niceName()}</legend>
        <AutoLine ctx={ctx.subCtx(b => b.dLNTemplate)} />
        <AutoLine ctx={ctx.subCtx(b => b.signatureEmailReceiver)} />
      </fieldset>
    </div>
  );
}


