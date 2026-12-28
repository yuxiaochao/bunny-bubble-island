"""Independent leaderboard stack; never changes or scans the existing save table."""
import json
from pathlib import Path
root=Path(__file__).resolve().parent
ref=lambda v:{"Ref":v}
att=lambda r,p:{"Fn::GetAtt":[r,p]}
sub=lambda v:{"Fn::Sub":v}
name="bunny-bubble-island-leaderboard"
guest="bunny-bubble-island-guest-saves"
def index(n,key):
    return {"IndexName":n,"KeySchema":[{"AttributeName":"board","KeyType":"HASH"},{"AttributeName":key,"KeyType":"RANGE"}],
            "Projection":{"ProjectionType":"INCLUDE","NonKeyAttributes":["nickname","hero","clears","trialStars","duels"]},
            "OnDemandThroughput":{"MaxReadRequestUnits":20,"MaxWriteRequestUnits":20}}
resources={
 "RankTable":{"Type":"AWS::DynamoDB::Table","DeletionPolicy":"Retain","UpdateReplacePolicy":"Retain","Properties":{
   "TableName":name,"BillingMode":"PAY_PER_REQUEST","AttributeDefinitions":[{"AttributeName":k,"AttributeType":t} for k,t in [("token_hash","S"),("board","S"),("campaign_score","N"),("trial_score","N")]],"KeySchema":[{"AttributeName":"token_hash","KeyType":"HASH"}],"GlobalSecondaryIndexes":[index("MainRank","campaign_score"),index("TrialRank","trial_score")],"OnDemandThroughput":{"MaxReadRequestUnits":20,"MaxWriteRequestUnits":20},"SSESpecification":{"SSEEnabled":True},"Tags":[{"Key":"Project","Value":"bunny-bubble-island"}]}},
 "LogGroup":{"Type":"AWS::Logs::LogGroup","Properties":{"LogGroupName":"/aws/lambda/"+name,"RetentionInDays":7}},
 "Role":{"Type":"AWS::IAM::Role","Properties":{"AssumeRolePolicyDocument":{"Version":"2012-10-17","Statement":[{"Effect":"Allow","Principal":{"Service":["lambda.amazonaws.com"]},"Action":"sts:AssumeRole"}]},"Policies":[{"PolicyName":"IsolatedLeaderboard","PolicyDocument":{"Version":"2012-10-17","Statement":[
   {"Effect":"Allow","Action":["dynamodb:GetItem"],"Resource":sub("arn:${AWS::Partition}:dynamodb:${AWS::Region}:${AWS::AccountId}:table/"+guest)},
   {"Effect":"Allow","Action":["dynamodb:GetItem","dynamodb:PutItem","dynamodb:DeleteItem"],"Resource":att("RankTable","Arn")},
   {"Effect":"Allow","Action":["dynamodb:Query"],"Resource":sub("${RankTable.Arn}/index/*")},
   {"Effect":"Allow","Action":["logs:CreateLogStream","logs:PutLogEvents"],"Resource":sub("arn:${AWS::Partition}:logs:${AWS::Region}:${AWS::AccountId}:log-group:/aws/lambda/"+name+":*")}
 ]}}]}},
 "Function":{"Type":"AWS::Lambda::Function","DependsOn":["LogGroup"],"Properties":{"FunctionName":name,"Runtime":"python3.13","Handler":"index.handler","Role":att("Role","Arn"),"Timeout":12,"MemorySize":512,"Environment":{"Variables":{"GUEST_TABLE":guest,"RANK_TABLE":ref("RankTable")}},"Code":{"ZipFile":(root/"leaderboard.py").read_text()},"Tags":[{"Key":"Project","Value":"bunny-bubble-island"}]}},
 "Api":{"Type":"AWS::ApiGatewayV2::Api","Properties":{"Name":name,"ProtocolType":"HTTP","CorsConfiguration":{"AllowOrigins":["https://bunny-bubble-island.amplify.app"],"AllowMethods":["POST","OPTIONS"],"AllowHeaders":["content-type","apikey"],"MaxAge":600}}},
 "Integration":{"Type":"AWS::ApiGatewayV2::Integration","Properties":{"ApiId":ref("Api"),"IntegrationType":"AWS_PROXY","IntegrationUri":att("Function","Arn"),"PayloadFormatVersion":"2.0","TimeoutInMillis":15000}},
 "Permission":{"Type":"AWS::Lambda::Permission","Properties":{"Action":"lambda:InvokeFunction","FunctionName":att("Function","Arn"),"Principal":"apigateway.amazonaws.com","SourceArn":sub("arn:${AWS::Partition}:execute-api:${AWS::Region}:${AWS::AccountId}:${Api}/*/POST/rest/rpc/bubble_rank_*")}},
 "Stage":{"Type":"AWS::ApiGatewayV2::Stage","DependsOn":["ListRoute","MemberRoute","Permission"],"Properties":{"ApiId":ref("Api"),"StageName":"$default","AutoDeploy":True,"DefaultRouteSettings":{"ThrottlingBurstLimit":6,"ThrottlingRateLimit":3}}}
}
for name_,endpoint in [("ListRoute","bubble_rank_list"),("MemberRoute","bubble_rank_member")]:
 resources[name_]={"Type":"AWS::ApiGatewayV2::Route","Properties":{"ApiId":ref("Api"),"RouteKey":"POST /rest/rpc/"+endpoint,"AuthorizationType":"NONE","Target":sub("integrations/${Integration}")}}
print(json.dumps({"AWSTemplateFormatVersion":"2010-09-09","Description":"Bunny Bubble Island opt-in public progress leaderboard","Resources":resources,"Outputs":{"ApiUrl":{"Value":att("Api","ApiEndpoint")},"TableName":{"Value":ref("RankTable")}}},ensure_ascii=False,indent=2))
