import React, { useEffect, useState } from 'react';
import { Col, Row, Collapse } from 'antd';
import './SubscriptionExtensionSummary.less';
import moment from 'moment';
import { DownloadLink } from '../../dataUsageRights/DownloadLink';

export function ExtensionInformation({ index, extensionObject }) {
    const { startDate, endDate, description, accomplishments, risksAssociated, attachments } = extensionObject;
    const dateRange = `${moment(startDate).format('MM/DD/YYYY').toString()} - ${moment(endDate)
        .format('MM/DD/YYYY')
        .toString()}`;

    return (
        <>
            <div className="title-with-hrline">EXTENSION INFORMATION (EXT {index})</div>
            <Row>
                <Col span={4} className="ext-label">
                    Extending access dates
                </Col>
                <Col className="col-data">{dateRange}</Col>
            </Row>
            <Row>
                <Col span={4} className="ext-label">
                    Extending need
                </Col>
                <Col className="col-data">{description}</Col>
            </Row>
            <Row>
                <Col span={4} className="ext-label">
                    Accomplishments
                </Col>
                <Col className="col-data">{accomplishments}</Col>
            </Row>
            <Row>
                <Col span={4} className="ext-label">
                    Risks
                </Col>
                <Col className="col-data">{risksAssociated}</Col>
            </Row>
            {attachments && (
                <Row>
                    <Col span={4} className="ext-label">
                        Attachments
                    </Col>
                    <Col className="col-data">
                        <p
                            style={{
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'flex-start',
                                alignItems: 'start',
                                gap: '20px',
                            }}
                        >
                            {attachments?.map((attachment, _index) => (
                                <DownloadLink key={attachment?.id} record={attachment} />
                            ))}
                        </p>
                    </Col>
                </Row>
            )}
        </>
    );
}

export function UpgradeInformation({ index, upgradeObject }) {
    const { startDate, endDate, upgradeDescription, accomplishments,extensionDescription, risksAssociated, attachments } = upgradeObject;
    const dateRange = `${moment(startDate).format('MM/DD/YYYY').toString()} - ${moment(endDate)
        .format('MM/DD/YYYY')
        .toString()}`;

    return (
        <>
            <div className="title-with-hrline">UPGRADE INFORMATION (UPG {index})</div>
            <Row>
                <Col span={4} className="ext-label">
                    Why new product version
                </Col>
                <Col className="col-data">{upgradeDescription}</Col>
            </Row>
            <Row>
                <Col span={4} className="ext-label">
                    Data access timeline
                </Col>
                <Col className="col-data">{dateRange}</Col>
            </Row>
            <Row>
                <Col span={4} className="ext-label">
                    Why subscription extension
                </Col>
                <Col className="col-data">{extensionDescription}</Col>
            </Row>
            <Row>
                <Col span={4} className="ext-label">
                    Accomplishments
                </Col>
                <Col className="col-data">{accomplishments}</Col>
            </Row>
            <Row>
                <Col span={4} className="ext-label">
                    Risks in additional time
                </Col>
                <Col className="col-data">{risksAssociated}</Col>
            </Row>
            {attachments && (
                <Row>
                    <Col span={4} className="ext-label">
                        Attachments
                    </Col>
                    <Col className="col-data">
                        <p
                            style={{
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'flex-start',
                                alignItems: 'start',
                                gap: '20px',
                            }}
                        >
                            {attachments?.map((attachment, _index) => (
                                <DownloadLink key={attachment?.id} record={attachment} />
                            ))}
                        </p>
                    </Col>
                </Row>
            )}
        </>
    );
}

export default function SubscriptionExtensionSummary({
    urn,
    loading,
    error,
    data,
}: {
    urn: any;
    loading: any;
    error: any;
    data: any;
}) {
    const { Panel } = Collapse;
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [optionsList, setOptionsList] =  useState<any[]>([])
    const [upgradesList, setUpgradesList] = useState([]);
    const [extensionsList, setExtensionsList] = useState([]);
    const [combinedList, setCombinedList] = useState<any[]>([])
    let upgrades = [];
    let extensions = [];
    useEffect(() => {
        if (data != undefined) {
            upgrades = data?.dfSubscription?.dfSubscriptionUpgrades?.upgrades;
            extensions = data?.dfSubscription?.dfSubscriptionExtensions?.extensions;
            setUpgradesList(upgrades);
            setExtensionsList(extensions);
            if (upgrades && extensions) {
                setOptionsList(
                    upgrades.concat(extensions));
            } else if (upgrades && !extensions) {
                setOptionsList(upgrades);
            } else if (!upgrades && extensions) {
                setOptionsList(extensions);
            }
        }
    }, data?.dfSubscription);
    // sort list and set it to combinedList
    useEffect(() => {
        const sortOptionsList = (list) => {
            return list.sort((a, b) => b.creationTimestamp - a.creationTimestamp);
        };
        if (optionsList) {
            setCombinedList(sortOptionsList([...optionsList]));
        }
    }, [optionsList]);

    let numberofExtensions = extensionsList?.length || 0;
    let numberofUpgrades = upgradesList?.length || 0;
    const numberofCombined = combinedList?.length || 0;
    return (
        <>
            {/* ToDo: Compute this section only when we have extensions */}
            {numberofCombined? (
                <div className="subscription-ext-summary">
                    {/* check what the latest option is, use number of said option to adjust
                    index options used for numbering */}
                        {Object.hasOwn(combinedList[0], "upgradeDescription") ? (
                            --numberofUpgrades,
                            <UpgradeInformation
                                index={numberofUpgrades+1}
                                upgradeObject={combinedList[0]}
                            />
                        ) :(
                            --numberofExtensions,
                            <ExtensionInformation
                                index={numberofExtensions+1}
                                extensionObject={combinedList[0]}
                            />
                        )}
                    {/* Showing past extensions (if it exists) */}
                    {numberofCombined > 1 && (numberofUpgrades > 0 || numberofExtensions > 0)  && (
                        <Collapse ghost expandIconPosition="right">
                            <Panel
                                header={
                                    isCollapsed ? (
                                        <div onClick={() => setIsCollapsed(false)} className="collapse-panel">
                                            Hide previous extensions or upgrades
                                        </div>
                                    ) : (
                                        <div onClick={() => setIsCollapsed(true)} className="collapse-panel">
                                            Show info from past extensions or upgrades
                                        </div>
                                    )
                                }
                                key=""
                            >
                                {/* ToDo: Mapping logic plus index integration */}
                                {combinedList.map((currElement, index) => {
                                    if (index > 0 && (numberofExtensions > 0 || numberofUpgrades > 0))
                                        return (
                                            // Check whether the object is an upgrade or extension
                                            // decreease number of option accordingly
                                            Object.hasOwn(currElement, "upgradeDescription") ? (
                                                --numberofUpgrades,
                                                <UpgradeInformation
                                                    index={numberofUpgrades+1}
                                                    upgradeObject={currElement}
                                                />
                                            ) : (
                                                --numberofExtensions,
                                                <ExtensionInformation
                                                    index={numberofExtensions+1}
                                                    extensionObject={currElement}
                                                />
                                            )
                                        ); // equivalent to list[index]
                                })}
                            </Panel>
                        </Collapse>
                    )}
                    <div className="title-with-hrline">INITIAL SUBSCRIPTION</div>
                </div>
            ) : (
                ''
            )}
        </>
    );
}
