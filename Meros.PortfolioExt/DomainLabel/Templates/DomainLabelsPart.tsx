import { CustomPartProps } from "../../../../Framework/Extensions/Signum.Dashboard/DashboardClient";
import { IDomainEntity } from "../../../Meros.Project/Meros.Project";
import { DomainLabels } from "./DomainLabel";

export default function DomainLabelsPart(p: CustomPartProps<IDomainEntity>): React.JSX.Element | string {
  return <DomainLabels domain={p.entity!} />;
}

