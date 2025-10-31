import React from 'react';
import { Divider, Image, Modal, Row, Typography } from 'antd';
import styled from 'styled-components';
import errorOutline from '../../../images/errorOutline.svg';
import infoLogo from '../../../images/infoicon.svg';
import lockOpen from '../../../images/lockopen.svg';
import { NewStyledButton } from '../../shared/styleUtils';
import './InstructionsModal.less';
import toolTips from './ProductTooltips.json';

type ModalProps = {
    modalOkText?: string;
    modalTitle?: string | undefined;
    modalVisible?: boolean;
    setModalVisible?: any;
    productVersioningFlag?: boolean;
    isPublished?: boolean;
    entityType?: string;
};
const ModalBody = styled(Typography.Text)`
    font-family: 'Enterprise Sans VF' !important;
    font-size: 16px;
    font-weight: 400;
    line-height: 24px;
    letter-spacing: 0px;
    text-align: left;
`;

const LogoImage = styled(Image)`
    display: inline-block;
    height: 20px;
`;
LogoImage.defaultProps = {
    preview: false,
};

export const InstructionsModal = ({
    modalOkText,
    modalTitle,
    modalVisible,
    setModalVisible,
    productVersioningFlag,
    isPublished,
    entityType,
}: ModalProps) => {
    const onOk = () => {
        setModalVisible(false);
    };
    const isDataProduct = entityType === 'DataProduct';
    const isDataAsset = entityType === 'DataAsset';
    const isDataAccessGroup = entityType === 'DataAccessGroup';
    const isSubscription = entityType === 'Subscription';
    const isSubscriptionExtension = entityType === 'SubscriptionExtension';
    const isSubscriptionUpgrade = entityType === 'SubscriptionUpgrade';
    return (
        <>
            <Modal
                title={modalTitle}
                className="instructions-modal"
                open={modalVisible}
                // centered
                keyboard
                closable
                onCancel={() => setModalVisible(false)}
                okType="primary"
                okButtonProps={{ hidden: true }}
                cancelButtonProps={{ hidden: true }}
                footer={null}
                width={1000}
            >
                {isDataAsset && <InstructionsForDataAsset />}
                {isDataAccessGroup && <InstructionsForDataAccessGroup />}
                {isDataProduct && (
                    <ModalBody>
                        {productVersioningFlag && isPublished ? (
                            <>
                                <InstructionsForPolicyUsersWithPublishedProduct /> <br />
                                <InstructionsForPolicyUsers />
                            </>
                        ) : productVersioningFlag ? (
                            <InstructionsForPolicyUsers />
                        ) : (
                            <InstructionsForNonPolicyUsers />
                        )}
                    </ModalBody>
                )}
                {isSubscription && <InstructionsForSubscription />}
                {(isSubscriptionExtension || isSubscriptionUpgrade) && <InstructionsForSubscriptionExtension />}
                <div className="button-div">
                    <NewStyledButton isPrimary baseColor="#0066F5" onClick={onOk}>
                        {modalOkText}
                    </NewStyledButton>
                </div>
            </Modal>
        </>
    );
};

const InstructionsForDataAsset = (): JSX.Element => {
    return (
        <div className="bulleted-list">
            As a Data Asset Owner, your role includes ensuring that the information documented for the Data Asset is
            accurate, complete and useful for user consumption and data discovery. Each Data Asset Owner should ensure
            proper updates are made to the Data Asset as the asset matures or changes (e.g. - Additional sub domains
            data added to the Asset, or a new access policy being implemented).
        </div>
    );
};
const InstructionsForDataAccessGroup = (): JSX.Element => {
    return (
        <div className="bulleted-list">
            <ul style={{ listStyleType: 'disc' }}>
                <li>
                    <text className="important-text">
                        A Data Access Group represents a group of users, and is associated with one or more Data Subscriptions in order to access Data Products.
                    </text>
                </li>
                <br />
                <li>
                    <text className="important-text">
                        A Data Access Group requires two Admin users upon creation. Admins can add or remove other Admins or Viewers.
                    </text>
                </li>
                <br />
                <li>
                    <text className="important-text">
                        Teams can create multiple Data Access Groups for a given Resource Group which allows greater control and flexibility over data access needs.
                    </text>
                </li>
                <br />
                <li>
                    <text className="important-text">
                        Data Access Group Admins can now create and manage data subscriptions, which may incur computing costs.
                    </text>
                </li>
            </ul>
            <Divider />
            You can learn more about access groups and user privileges
            <a
                href="https://docs.hcp.uhg.com/data-catalog/data-product-subscription"
                className="hcdp-doc-link"
                target="_blank"
                style={{ color: '#31629B' }} rel="noreferrer"
            >
                {' '}
                here
            </a>
            .
        </div>
    );
};

const InstructionsForNonPolicyUsers = (): JSX.Element => {
    return (
        <div>
            <Row>
                <LogoImage src={errorOutline} className="error-icon" />
                <div>
                    <text className="important-text">
                        {' '}
                        &nbsp;&nbsp;For detailed instructions on how to register a Data Product please use this{' '}
                    </text>
                    <a
                        key="DataUseControlsDGTS"
                        className="data-use-hyperlink"
                        target="_blank"
                        href="https://docs.hcp.uhg.com/data-catalog/data-product-registration"
                        rel="noreferrer"
                    >
                        <text> &nbsp;Registration Guide</text>
                    </a>
                    {'. '}
                </div>
                <br />
                <br />
            </Row>
            <Row>
                <LogoImage src={errorOutline} className="error-icon" />
                <div className="instructions-text">
                    <text className="important-text">Fields marked with a lock icon </text>
                    <LogoImage src={lockOpen} className="lock-icon" />
                    <text className="important-text">
                        {' '}
                        will not be editable once approvals ave been received and the Data Product is published in the
                        catalog.
                    </text>
                </div>
                <br />
            </Row>
            <Row>
                <LogoImage src={errorOutline} className="error-icon" />
                <div className="instructions-text">
                    <text className="important-text">
                        As a Data Product Owner, the role includes considering the ways that UHG collects and monitors
                        data use and data access restrictions that can affect the ways that data products are
                        constructed. Consider whether the product contains any customer level identifier data customer
                        segment, site, customer account group, or other identifier, etc.) listed in{' '}
                    </text>
                    <a
                        key="DataUseControlsDGTS"
                        className="data-use-hyperlink"
                        target="_blank"
                        href={toolTips.product_form.data_use_categories.offshore_link}
                        rel="noreferrer"
                    >
                        <text> Optum Global Governance Review Process </text>
                    </a>{' '}
                    or
                    <a
                        key="DataUseControlsDGTS"
                        className="data-use-hyperlink"
                        target="_blank"
                        href={toolTips.product_form.maininfo.dataset_trackingSystem_link}
                        rel="noreferrer"
                    >
                        <text> Data Governance Tracking System</text>
                    </a>
                    {' (DGTS). '}
                    DGTS overview & access instructions can be found in
                    <a
                        key="DataUseControlsDGTS"
                        className="data-use-hyperlink"
                        target="_blank"
                        href={toolTips.product_form.maininfo.data_governanceOverview_link}
                        rel="noreferrer"
                    >
                        <text> Data Governance Overview</text>
                    </a>
                    {'. '}
                </div>
                <br />
            </Row>
        </div>
    );
};

const InstructionsForPolicyUsersWithPublishedProduct = (): JSX.Element => {
    return (
        <div className="instructions-modal-published-product-edit">
            <div className="instructions-modal-published-logo-info">
                <LogoImage src={infoLogo} className="error-icon" />
            </div>

            <div className="published-instructions-text">
                <ul style={{ listStyleType: 'disc' }}>
                    <li>
                        <text className="important-text">
                            Any addition of new datasets will be made available to subscribers who choose to upgrade to
                            new version.
                        </text>
                    </li>
                    <li>
                        <text className="important-text">
                            Changes to classifications (without new datasets) will be enforced on the current version
                            and will trigger a review of all active subscriptions.
                        </text>
                    </li>
                    <li>
                        <text className="important-text">
                            Additional datasets paired with classification changes will require that the Data Product
                            undergoes a governance approval process before subscribers can upgrade.
                        </text>
                    </li>
                    <li>
                        <text className="important-text">
                            Removed Datasets will be enforced without the creation of a new version, subscribers will
                            immediately lose access to Datasets you remove from the Catalog.
                        </text>
                    </li>
                    <li>
                        <text className="important-text">
                            {' '}
                            For more details on Data Product Edits please visit the{' '}
                        </text>
                        <a
                            key="DataUseControlsDGTS"
                            className="data-use-hyperlink"
                            target="_blank"
                            href="https://docs.hcp.uhg.com/data-catalog/data-product-registration"
                            rel="noreferrer"
                        >
                            <text> &nbsp;Editing a Data Product Guide.</text>
                        </a>
                    </li>
                </ul>
            </div>
        </div>
    );
};

const InstructionsForPolicyUsers = (): JSX.Element => {
    return (
        <div>
            <Row>
                <LogoImage src={errorOutline} className="error-icon" />
                <div>
                    <text className="important-text">
                        {' '}
                        &nbsp;&nbsp;For detailed instructions on how to register a Data Product please use this{' '}
                    </text>
                    <a
                        key="DataUseControlsDGTS"
                        className="data-use-hyperlink"
                        target="_blank"
                        href="https://docs.hcp.uhg.com/data-catalog/data-product-registration"
                        rel="noreferrer"
                    >
                        <text> &nbsp;Registration Guide</text>
                    </a>
                    {'. '}
                </div>
                <br />
                <br />
            </Row>
            <Row>
                <LogoImage src={errorOutline} className="error-icon" />
                <div className="instructions-text">
                    <text className="important-text">
                        As a Data Product Owner, the role includes considering the ways that UHG collects and monitors
                        data use and data access restrictions that can affect the ways that data products are
                        constructed. Consider whether the product contains any customer level identifier data customer
                        segment, site,customer account group, or other identifier, etc.) listed in{' '}
                    </text>
                    <a
                        key="DataUseControlsDGTS"
                        className="data-use-hyperlink"
                        target="_blank"
                        href={toolTips.product_form.data_use_categories.offshore_link}
                        rel="noreferrer"
                    >
                        <text> Optum Global Governance Review Process </text>
                    </a>{' '}
                    or
                    <a
                        key="DataUseControlsDGTS"
                        className="data-use-hyperlink"
                        target="_blank"
                        href={toolTips.product_form.maininfo.dataset_trackingSystem_link}
                        rel="noreferrer"
                    >
                        <text> Data Governance Tracking System</text>
                    </a>
                    {' (DGTS). '}
                    DGTS overview & access instructions can be found in
                    <a
                        key="DataUseControlsDGTS"
                        className="data-use-hyperlink"
                        target="_blank"
                        href={toolTips.product_form.maininfo.data_governanceOverview_link}
                        rel="noreferrer"
                    >
                        <text> Data Governance Overview</text>
                    </a>
                    {'. '}
                </div>
                <br />
            </Row>
        </div>
    );
};

const InstructionsForSubscription = (): JSX.Element => {
    return (
        <ul style={{ listStyleType: 'disc', paddingLeft: 20 }}>

            <li>  An active Application group is required to submit a subscription to capture the GL for any infrastructure charges required for using this data. If an Application Resource Group was newly created, it can take a few minutes to populate within this form.</li>
            <br />
            <li>  If your intended use relates to AI/ML, review the
                <a
                    href='https://uhgazure.sharepoint.com/sites/ResponsibleUseofAI?OR=Teams-HL&CT=1677783008050'
                    target="_blank"
                    rel="noreferrer"
                    style={{
                        fontSize: '14px',
                        lineHeight: '16.1px',
                        color: '#0066f5',
                        display: 'inline-flex',
                    }}>&nbsp;Responsible Use of Machine Learning
                </a>.
            </li>
            <br />
            <li>  If offshore resources will have access to this data, an approved
                <a
                    href='https://uhg-egrc.archerirm.us/apps/ArcherApp/Home.aspx?requestUrl=..%2fFoundation%2fWorkspaceDashboard.aspx%3fworkspaceId%3d109%26dashboardId%3d351#'
                    target="_blank"
                    rel="noreferrer"
                    style={{
                        fontSize: '14px',
                        lineHeight: '16.1px',
                        color: '#0066f5',
                        display: 'inline-flex',
                    }}>&nbsp;Global Legal Review
                </a> with Optum Global Governance will be required to submit this subscription.
            </li>
            <br />
            <li>  If the subscription is related to project (development lifecycle), a project plan will be required for approval and can be attached in this form. A project plan template can be found
                <a
                    href='https://uhgazure.sharepoint.com/:x:/r/teams/Kafka2/Shared%20Documents/Data%20Catalog%20Support/Project%20Plan%20Template.xlsx?d=w5d74a1d15ee3487f897860c5726bfb6c&csf=1&web=1&e=PQeB6k'
                    target="_blank"
                    rel="noreferrer"
                    style={{
                        fontSize: '14px',
                        lineHeight: '16.1px',
                        color: '#0066f5',
                        display: 'inline-flex',
                    }}>&nbsp;here
                </a>.
            </li>
        </ul>
    )
}

const InstructionsForSubscriptionExtension = (): JSX.Element => {
    return (
        <ul style={{ listStyleType: 'disc', paddingLeft: 20 }}>
            <li>  Submission of this form will trigger the subscription approval workflow. Progress can be tracked within 'My Data' or the 'Approval' tab within the subscription details view.</li>
            <br />
            <li>  Access to the data product will continue for viewers within your access group until the subscription end date. Access will be extended or reinstated if this extension request is approved. </li>
        </ul>
    )
}