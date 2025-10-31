import React from 'react';
import { SettingFilled, InfoCircleFilled } from '@ant-design/icons';
import './ValidationsBox.less';

interface ValidationBoxProps {
    id: string;
    isInfo?: boolean;
}

export const ValidationBox = ({ id, isInfo = false }: ValidationBoxProps): JSX.Element => {
    const validationTextHandler = (case_id) => {
        if (case_id === 'aide-non-compliant') {
            return (
                <>
                    This application is out-of-compliance with security requirements. Visit the {' '}
                    <a
                        href="https://docs.hcp.uhg.com/account-manager/security-&-compliance"
                        target="_blank"
                        rel="noreferrer"
                        className='data-use-hyperlink'
                    >
                        Security & Compliance Data{' '}
                    </a>
                    page for resolution. <br/> You will not be able to submit a subscription or manage users in the access group until 
                    the application is compliant. <br/> It can take up to 24 hours for the application updates to reflect in the Catalog. 
                </>
            )
        }
        if (case_id === 'no-app-groups') {
            return (
                <>
                    You must be an application owner or have an admin or console role within an {' '}
                    <a
                        className="data-use-hyperlink"
                        target="_blank"
                        href="https://docs.hcp.uhg.com/hcp-developer-guide/resource-groups"
                        rel="noreferrer"
                    >
                        {' '}
                        Application Resource Group{' '}
                    </a>
                    to submit a subscription. Reach out the {' '}
                    <a
                        className="data-use-hyperlink"
                        target="_blank"
                        href="https://console.hcp.uhg.com/resource-groups"
                        rel="noreferrer"
                    >
                        {' '}
                        application owner{' '}
                    </a>
                    to determine what steps are necessary to submit this subscription.
                </>
            );
        }
        if (case_id === 'no-res-group') {
            return (
                <>
                    No resource group exists for the Application ID selected. An Application Resource Group can be
                    created by an
                    <a className="data-use-hyperlink" target="_blank" href="https://aide.optum.com/" rel="noreferrer">
                        {' '}
                        application owner{' '}
                    </a>{' '}
                    on
                    <a
                        className="data-use-hyperlink"
                        target="_blank"
                        href="https://console.hcp.uhg.com/resource-groups"
                        rel="noreferrer"
                    >
                        {' '}
                        HCP Console
                    </a>
                    .
                </>
            );
        }
        if (case_id === 'no-req-roles') {
            return (
                <>
                    An admin or contributor role within the Application Resource Group is required to submit a subscription.
                    An Application Resource Group can be created by an {' '}
                    <a
                        className="data-use-hyperlink"
                        target="_blank"
                        href="https://aide.optum.com"
                        rel="noreferrer"
                    >
                        application owner{' '}
                    </a>
                    on {' '}
                    <a
                        className="data-use-hyperlink"
                        target="_blank"
                        href="https://console.hcp.uhg.com/resource-groups"
                        rel="noreferrer"
                    >
                        HCP Console{' '}
                    </a>
                    . An overview on Resource Groups can be found {' '}
                    <a
                        className="data-use-hyperlink"
                        target="_blank"
                        href="https://docs.hcp.uhg.com/hcp-developer-guide/resource-groups"
                        rel="noreferrer"
                    >
                        HCP Console{' '}
                    </a>
                </>
            );
        }
        if (case_id === 'active-subscription') {
            return (
                <>
                    This Application Resource group has an active or pending subscription to this data product. Please
                    review existing subscription prior to submission.
                </>
            );
        }
        if (case_id === 'active-subscription-review') {
            return (
                <>
                    This Application Resource group has an active or pending subscription to this data product. Please
                    review existing subscription prior to submission.
                </>
            );
        }
        if (case_id === 'no-dag-users') {
            return (
                <>
                    The initial set-up of the Data Access Group must be completed before you can continue with this
                    subscription. Set-up can be completed through &quot;Manage Group&quot; button above or in the Access
                    Groups tab within My Data.
                </>
            );
        }
        if (case_id === 'caution-for-timeline') {
            return (
                <>
                    The timeline for data access cannot be more than 12 months. Any subscriptions requiring continuous
                    data access will be subject to an annual review.
                </>
            );
        }
        if (case_id === 'dag-exists-with-name') {
            return (
                <>
                    Data Access Group already exists. You can view your Data Access Groups under My Data &gt; Access Groups Tab
                </>
            );
        }
        if (case_id === 'multiple-roles') {
            return (
                <>
                    You are member of multiple approver groups! We need to know on behalf of which group you are adding additional approvers. 
                </>
            )
        }
        if (case_id === 'dag-has-nonUserId') {
            return (
                <>
                    Selected Data Access Group contains Non-Users as Data Viewers, <br/> they may not get access to the subscription.
                </>
            );
        }
        return '';
    };

    let className = 'validation-box validation-box-alert';
    if (id === 'no-dag-users' || id === 'no-req-roles' || id === 'no-app-groups' || id === 'no-res-group' || id === 'dag-exists-with-name' || id === 'dag-has-nonUserId') {
        className = 'validation-box-alert';
    } else if (id === 'active-subscription-review') {
        className = 'validation-box-review-page validation-box-alert';
    } else if (id === 'aide-non-compliant') {
        className = 'validation-box-alert';
    } 

    return (
        <div className={className}>
            {isInfo ? <InfoCircleFilled className='alert-icon' /> : <SettingFilled className='alert-icon' />}
            <span className="alert-message">{validationTextHandler(id)}</span>
        </div>
    );
};
