import * as React from 'react'
import { CommentEntity } from '../Agile360.Working'
import { TypeContext, ValueLine, EntityLine, Binding } from '@framework/Lines'
import TaskHtmlEditor from './TaskHtmlEditor';

export default function Comment(p: { ctx: TypeContext<CommentEntity> }) {

  var ctx = p.ctx;
  return (
    <div>
      <EntityLine ctx={ctx.subCtx(b => b.user)} readOnly />
      <EntityLine ctx={ctx.subCtx(b => b.task)} readOnly />
      <ValueLine ctx={ctx.subCtx(b => b.creationDate)} readOnly />
      <TaskHtmlEditor ctx={ctx.subCtx(c => c.text)} readonly={ctx.readOnly} />
    </div>
  );
}
