import React from "react";
import { EntityLine, LineBaseProps, TypeContext } from "@framework/Lines";
import { Lite } from "@framework/Signum.Entities";
import { ExternalProjectMemberEntity, IProjectMember, ProjectEntity, ProjectMemberEntity } from "../Meros.Project";

export default function ProjectMemberLine({ ctx, project, ...p }: { ctx: TypeContext<IProjectMember | Lite<IProjectMember> | null>, project: Lite<ProjectEntity> } & Omit<LineBaseProps, "ctx">) {
  return (
    <EntityLine ctx={ctx} {...p}
    findOptionsDictionary={{
      [ProjectMemberEntity.typeName]: { queryName: ProjectMemberEntity, filterOptions: [{ token: ProjectMemberEntity.token(a => a.project), value: project }] },
      [ExternalProjectMemberEntity.typeName]: {queryName: ExternalProjectMemberEntity,filterOptions: [{ token: ExternalProjectMemberEntity.token(a => a.project), value: project },]},
      }}
    />
  );
}
             
