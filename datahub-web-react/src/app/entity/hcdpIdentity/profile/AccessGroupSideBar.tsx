import styled from "styled-components";
import { SidebarHeader } from "../../shared/containers/profile/sidebar/SidebarHeader";

const StatusSidebar = styled.div`
    color: #000000;
    font-weight: 400;
    display: flex;
    flex-flow: column nowrap;
`;

const ProductStatus = styled.span`
    display: flex;
    align-items: center;
    gap: 10px;
`;

const StyledLink = styled.div`
    color: #0066f5;
    font-size: 14px;
    font-weight: 500;
`;

interface Props {
    properties?: any;
}

export const accessGroupAppID = ({ properties }: Props) => {


    return (
        <StatusSidebar>
            <SidebarHeader title="Application ID" />
            <ProductStatus>
                {properties?.aideID}
            </ProductStatus>
        </StatusSidebar>
    );
};

export const accessGroupResourceGroup = ({ properties }: Props) => {

    return (
        <StatusSidebar>
            <SidebarHeader title="Resource Group" />
            <ProductStatus>
                {properties?.resourceGroup}
            </ProductStatus>
        </StatusSidebar>
    );
};

export const activeMembersCount = ({ properties }: Props) => {

    return (
        <StatusSidebar>
            <SidebarHeader title="Active Members" />
            <ProductStatus>
                {properties?.activeMembersCount}
            </ProductStatus>
        </StatusSidebar>
    );
};

export const subscriptionCount = ({ properties }: Props) => {

    return (
        <StatusSidebar>
            <SidebarHeader title="Subscriptions" />
            <ProductStatus>
                {properties?.subCount}
            </ProductStatus>
        </StatusSidebar>
    );
};

export const AdminRoleInstructions = ({ properties }: Props) => {

    return (
        <StatusSidebar>
            <SidebarHeader title="Admin Role" />
            <ProductStatus>
                <>Can create, view and manage subscriptions and data access group users. <br /> This role does not grant data access.</>
            </ProductStatus>
        </StatusSidebar>
    );
};

export const ViewerRoleInstructions = ({ properties }: Props) => {

    return (
        <StatusSidebar>
            <SidebarHeader title="Viewer Role" />
            <ProductStatus>
                Can view subscriptions & Access Group users. <br /> This role grants data access.
            </ProductStatus>
        </StatusSidebar>
    );
};
