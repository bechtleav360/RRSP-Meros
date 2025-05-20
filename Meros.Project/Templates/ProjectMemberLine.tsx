import React from "react";
import { EntityLine, LineBaseProps, TypeContext } from "@framework/Lines";
import { Entity, Lite } from "@framework/Signum.Entities";
import { Finder } from "@framework/Finder";
import { ExternalProjectMemberEntity, IProjectMember, ProjectEntity, ProjectMemberEntity } from "../Meros.Project";
import { EntityLineProps } from "../../../Framework/Signum/React/Lines/EntityLine";
import { OrderProjectEntity } from "../Orders/Meros.Project.Orders";

export default function ProjectMemberLine<T extends IProjectMember | Lite<IProjectMember> | null>({ project, ...p }: EntityLineProps<T> & { project: Lite<Entity> }): React.JSX.Element {
  return (
    <EntityLine {...p as EntityLineProps<T>}
      findOptionsDictionary={{
        [ProjectMemberEntity.typeName]: { queryName: ProjectMemberEntity, filterOptions: [{ token: ProjectMemberEntity.token(a => a.project), value: project, frozen: true }] },
        [ExternalProjectMemberEntity.typeName]: { queryName: ExternalProjectMemberEntity, filterOptions: [{ token: ExternalProjectMemberEntity.token(a => a.project), value: project, frozen: true },] },
      }}
    />
  );
}

export function OrderProjectMemberLine<T extends IProjectMember | Lite<IProjectMember> | null>({ orderProject, ...p }: EntityLineProps<T> & { orderProject: Lite<OrderProjectEntity> }): React.JSX.Element {

  const projects = Finder.useInDBList(orderProject, OrderProjectEntity.token(o => o.entity.projects).element());

  return (
    <EntityLine {...p as EntityLineProps<T>}
      findOptionsDictionary={{
        [ProjectMemberEntity.typeName]: { queryName: ProjectMemberEntity, filterOptions: [{ token: ProjectMemberEntity.token(a => a.project), operation: 'IsIn', value: projects, frozen: true }] },
        [ExternalProjectMemberEntity.typeName]: { queryName: ExternalProjectMemberEntity, filterOptions: [{ token: ExternalProjectMemberEntity.token(a => a.project), operation: 'IsIn', value: projects, frozen: true },] },
      }}
    />
  );
}
